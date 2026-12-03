-- ===========================================================================
-- 0061_review_shop — a shop for photos: paid downloads and printed novelty items
--
-- Three rules, all enforced here and not in the page:
--
--   1. A photo is only ever sellable when the owner has switched it FOR SALE, and it is
--      still approved and on a public page. Un-approving or un-publishing a photo takes
--      it out of the shop at once, with nothing to clean up.
--   2. The shop itself has one master switch, OFF until the owner turns it on.
--   3. An order records what was bought and the price at the time. A paid order cannot
--      be edited into a different order afterwards.
--
-- Prices live in the products table, in cents. Nothing is charged here: payment and
-- printing are done by outside services reached from the Edge Function, and this file
-- only records what they report. Same lock-down as the rest of the review area: service
-- role only, no policies, via the Edge Function.
--
-- rollback:
--   drop table review.order_lines, review.orders, review.products, review.shop_settings;
--   alter table review.photos drop column for_sale;
--   and the review.shop_* / review.*_for_sale functions below.
-- ===========================================================================

alter table review.photos add column if not exists for_sale boolean not null default false;

create table if not exists review.shop_settings (
  id       boolean primary key default true check (id),
  enabled  boolean not null default false,
  currency text    not null default 'usd' check (currency ~ '^[a-z]{3}$')
);
insert into review.shop_settings (id) values (true) on conflict (id) do nothing;

create table if not exists review.products (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique check (key ~ '^[a-z0-9_]{2,40}$'),
  title       text not null check (length(title) between 1 and 80),
  kind        text not null check (kind in ('digital', 'printed')),
  price_cents integer not null check (price_cents between 100 and 100000),
  -- The print service's own product code. Printed items need one; a download has none.
  partner_sku text,
  active      boolean not null default false,
  sort        integer not null default 0,
  check ((kind = 'printed') = (partner_sku is not null))
);

create table if not exists review.orders (
  id                uuid primary key default gen_random_uuid(),
  status            text not null default 'pending'
                      check (status in ('pending', 'paid', 'fulfilling', 'shipped', 'failed', 'refunded')),
  payment_session   text unique,
  email             text check (email is null or email ~ '^[^@\s]+@[^@\s]+$'),
  ship_to           jsonb,
  currency          text not null check (currency ~ '^[a-z]{3}$'),
  total_cents       integer not null check (total_cents > 0),
  note              text,
  created_at        timestamptz not null default now(),
  paid_at           timestamptz
);
create index if not exists orders_status on review.orders (status, created_at);

create table if not exists review.order_lines (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references review.orders (id) on delete cascade,
  photo_id    uuid not null references review.photos (id),
  product_id  uuid not null references review.products (id),
  qty         integer not null default 1 check (qty between 1 and 20),
  unit_cents  integer not null check (unit_cents > 0),
  -- The print service's order number, once it has accepted this line.
  partner_ref text,
  unique (order_id, photo_id, product_id)
);

do $$
declare t text;
begin
  foreach t in array array['shop_settings', 'products', 'orders', 'order_lines'] loop
    execute format('alter table review.%I enable row level security', t);
    execute format('alter table review.%I force row level security', t);
    execute format('revoke all on review.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on review.%I to service_role', t);
  end loop;
end $$;

-- A starter catalog, all INACTIVE: the owner turns on only what the print service has been
-- set up for. Prices are placeholders the owner will set.
insert into review.products (key, title, kind, price_cents, partner_sku, active, sort) values
  ('download_large', 'Large photo download', 'digital', 500,  null,         false, 1),
  ('print_8x10',     '8 x 10 print',         'printed', 1200, 'PRINT_8X10', false, 2),
  ('mug_11oz',       '11 oz mug',            'printed', 1800, 'MUG_11OZ',   false, 3),
  ('tshirt',         'T-shirt',              'printed', 2400, 'TSHIRT',     false, 4),
  ('magnet',         'Fridge magnet',        'printed', 1000, 'MAGNET',     false, 5)
on conflict (key) do nothing;

-- --- The owner's controls ---------------------------------------------------

create or replace function review.shop_settings()
returns table (enabled boolean, currency text, for_sale bigint, public_photos bigint)
language sql stable set search_path = '' as $$
  select s.enabled, s.currency,
         (select count(*) from review.photos where for_sale and public_at is not null),
         (select count(*) from review.photos where public_at is not null)
    from review.shop_settings s where s.id
$$;

create or replace function review.set_shop_enabled(p_enabled boolean)
returns void language plpgsql set search_path = '' as $$
begin
  if p_enabled is null then raise exception 'on or off' using errcode = '22023'; end if;
  update review.shop_settings set enabled = p_enabled where id;
end $$;

-- Switch photos for sale or off sale. Only approved, public photos can go on sale.
-- Returns how many were changed.
create or replace function review.set_for_sale(p_ids uuid[], p_on boolean)
returns integer language plpgsql set search_path = '' as $$
declare n integer;
begin
  if p_on is null then raise exception 'on or off' using errcode = '22023'; end if;
  if p_on then
    update review.photos set for_sale = true
     where id = any (p_ids) and not for_sale and status = 'approved' and public_at is not null;
  else
    update review.photos set for_sale = false where id = any (p_ids) and for_sale;
  end if;
  get diagnostics n = row_count;
  return n;
end $$;

-- Un-publishing a photo also takes it off sale (the shop never shows a photo that is not public).
create or replace function review.photo_leaves_public()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.public_at is null or new.status <> 'approved' then new.for_sale := false; end if;
  return new;
end $$;
drop trigger if exists photos_leave_public on review.photos;
create trigger photos_leave_public before update on review.photos
  for each row execute function review.photo_leaves_public();

create or replace function review.set_product(p_key text, p_price_cents integer, p_active boolean, p_partner_sku text default null)
returns void language plpgsql set search_path = '' as $$
begin
  if p_price_cents is not null and p_price_cents not between 100 and 100000 then
    raise exception 'a price is between $1 and $1,000' using errcode = '22023';
  end if;
  if p_partner_sku is not null and (length(btrim(p_partner_sku)) = 0 or length(p_partner_sku) > 40) then
    raise exception 'a print code is 1 to 40 characters' using errcode = '22023';
  end if;
  -- A printed product can only be switched on once it has its print code.
  if p_active is true and exists (select 1 from review.products pr
        where pr.key = p_key and pr.kind = 'printed' and coalesce(btrim(p_partner_sku), pr.partner_sku) !~ '^[0-9]+$') then
    raise exception 'set this product''s print code (a number from the print service) before switching it on'
      using errcode = '22023';
  end if;
  update review.products set price_cents = coalesce(p_price_cents, price_cents),
         active = coalesce(p_active, active),
         partner_sku = case when kind = 'printed' then coalesce(btrim(p_partner_sku), partner_sku) else partner_sku end
   where key = p_key;
  if not found then raise exception 'no such product' using errcode = '22023'; end if;
end $$;

-- Every product, for the owner's screen.
create or replace function review.shop_products()
returns table (key text, title text, kind text, price_cents integer, partner_sku text, active boolean)
language sql stable set search_path = '' as $$
  select pr.key, pr.title, pr.kind, pr.price_cents, pr.partner_sku, pr.active from review.products pr order by pr.sort
$$;

-- The file a buyer may download for a PAID order (its digital line). Null path otherwise.
create or replace function review.order_download(p_session text)
returns table (path text, filename text)
language sql stable set search_path = '' as $$
  select p.large_path, p.filename
    from review.orders o
    join review.order_lines l on l.order_id = o.id
    join review.products pr on pr.id = l.product_id and pr.kind = 'digital'
    join review.photos p on p.id = l.photo_id
   where o.payment_session = p_session and o.status in ('paid', 'fulfilling', 'shipped') and p.large_path is not null
   limit 1
$$;

-- --- What a visitor can buy -------------------------------------------------

-- The products on offer for ONE photo. Empty unless the shop is on, the photo is for sale and public.
create or replace function review.shop_offer(p_photo uuid)
returns table (key text, title text, kind text, price_cents integer, currency text)
language sql stable set search_path = '' as $$
  select pr.key, pr.title, pr.kind, pr.price_cents, s.currency
    from review.shop_settings s
    join review.photos p on p.id = p_photo and p.for_sale and p.public_at is not null and p.status = 'approved'
    join review.products pr on pr.active
                           and (pr.kind <> 'digital' or p.large_path is not null)
   where s.id and s.enabled
   order by pr.sort
$$;

-- Start an order for ONE photo and one product. Prices come from here, never from the page.
-- Returns the new order, or nothing when the photo is not on offer.
create or replace function review.start_order(p_photo uuid, p_product text, p_qty integer)
returns table (order_id uuid, total_cents integer, currency text, title text, kind text)
language plpgsql set search_path = '' as $$
declare o record; oid uuid;
begin
  if p_qty is null or p_qty not between 1 and 20 then
    raise exception 'quantity is 1 to 20' using errcode = '22023';
  end if;
  select * into o from review.shop_offer(p_photo) f where f.key = p_product;
  if not found then return; end if;
  insert into review.orders (currency, total_cents)
    values (o.currency, o.price_cents * p_qty) returning id into oid;
  insert into review.order_lines (order_id, photo_id, product_id, qty, unit_cents)
    select oid, p_photo, pr.id, p_qty, o.price_cents from review.products pr where pr.key = p_product;
  return query select oid, o.price_cents * p_qty, o.currency, o.title, o.kind;
end $$;

-- Attach the payment service's session to a pending order.
create or replace function review.order_session(p_order uuid, p_session text)
returns void language plpgsql set search_path = '' as $$
begin
  update review.orders set payment_session = p_session
   where id = p_order and status = 'pending' and payment_session is null;
  if not found then raise exception 'that order cannot take a payment session' using errcode = '22023'; end if;
end $$;

-- The payment service says this session was paid. Safe to repeat. Returns the order,
-- or nothing when the session is unknown. The amount must match what we charged.
create or replace function review.order_paid(p_session text, p_amount_cents integer, p_email text, p_ship_to jsonb)
returns table (order_id uuid, newly_paid boolean)
language plpgsql set search_path = '' as $$
declare o review.orders;
begin
  select * into o from review.orders where payment_session = p_session for update;
  if not found then return; end if;
  if o.status <> 'pending' then
    return query select o.id, false; return;
  end if;
  if p_amount_cents is distinct from o.total_cents then
    update review.orders set status = 'failed',
           note = 'paid ' || coalesce(p_amount_cents::text, '?') || ' but the order was ' || o.total_cents
     where id = o.id;
    raise exception 'the amount paid does not match the order' using errcode = '22023';
  end if;
  update review.orders set status = 'paid', paid_at = now(), email = p_email, ship_to = p_ship_to
   where id = o.id;
  return query select o.id, true;
end $$;

-- Paid orders still to be sent to the print service, with what to print.
create or replace function review.orders_to_print()
returns table (order_id uuid, line_id uuid, photo_id uuid, web_path text, large_path text,
               partner_sku text, qty integer, ship_to jsonb)
language sql stable set search_path = '' as $$
  select o.id, l.id, l.photo_id,
         p.batch_id::text || '/' || p.file_hash || '-web.jpg', p.large_path,
         pr.partner_sku, l.qty, o.ship_to
    from review.orders o
    join review.order_lines l on l.order_id = o.id
    join review.products pr on pr.id = l.product_id and pr.kind = 'printed'
    join review.photos p on p.id = l.photo_id
   where o.status = 'paid' and l.partner_ref is null
   order by o.paid_at
$$;

create or replace function review.line_printed(p_line uuid, p_partner_ref text)
returns void language plpgsql set search_path = '' as $$
declare oid uuid;
begin
  if p_partner_ref is null or length(p_partner_ref) = 0 then
    raise exception 'the print order number is needed' using errcode = '22023';
  end if;
  update review.order_lines set partner_ref = p_partner_ref where id = p_line and partner_ref is null
    returning order_id into oid;
  if not found then return; end if;
  update review.orders o set status = 'fulfilling'
   where o.id = oid and o.status = 'paid'
     and not exists (select 1 from review.order_lines l
                      join review.products pr on pr.id = l.product_id and pr.kind = 'printed'
                     where l.order_id = oid and l.partner_ref is null);
end $$;

-- A paid order's lines cannot be rewritten.
create or replace function review.order_lines_frozen()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select status from review.orders where id = old.order_id) <> 'pending'
     and (new.photo_id, new.product_id, new.qty, new.unit_cents)
         is distinct from (old.photo_id, old.product_id, old.qty, old.unit_cents) then
    raise exception 'a paid order cannot be changed' using errcode = '23514';
  end if;
  return new;
end $$;
drop trigger if exists order_lines_frozen on review.order_lines;
create trigger order_lines_frozen before update on review.order_lines
  for each row execute function review.order_lines_frozen();

do $$
declare f text;
begin
  foreach f in array array[
    'photo_leaves_public()', 'order_lines_frozen()',
    'shop_settings()', 'set_shop_enabled(boolean)', 'set_for_sale(uuid[], boolean)',
    'set_product(text, integer, boolean, text)', 'shop_products()', 'order_download(text)', 'shop_offer(uuid)', 'start_order(uuid, text, integer)',
    'order_session(uuid, text)', 'order_paid(text, integer, text, jsonb)', 'orders_to_print()',
    'line_printed(uuid, text)'] loop
    execute format('revoke all on function review.%s from public, anon, authenticated', f);
    execute format('grant execute on function review.%s to service_role', f);
  end loop;
end $$;
