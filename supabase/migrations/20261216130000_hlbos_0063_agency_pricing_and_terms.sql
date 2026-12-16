-- ===========================================================================
-- Agency OS pricing and payment terms (doc 77, migration 0063).
--
-- Pricing is DATA, not code: any offering can carry one-time, setup, monthly,
-- annual, commission, deposit and custom-quote components, each optionally a
-- "starting at" minimum. New offerings need no application change.
--
-- Replaces the single agency.offerings.list_price_cents column (the table was
-- empty everywhere this migration is applied; it carried no data).
--
-- agency.seed_launch_catalog(tenant) loads the CEO's stated launch prices as
-- PROVISIONAL and INACTIVE. It is a function, not seed rows: nothing is loaded
-- until the owner calls it, and nothing is advertised until an offering is
-- activated.
--
-- rollback:
--   DROP TABLE IF EXISTS agency.quote_lines, agency.quotes, agency.payment_terms, agency.price_components CASCADE;
--   DROP FUNCTION IF EXISTS agency.save_offering(uuid,extensions.citext,text,agency.division,agency.billing_type,boolean,boolean);
--   DROP FUNCTION IF EXISTS agency.add_price_component(uuid,uuid,agency.price_kind,bigint,numeric,boolean,boolean);
--   DROP FUNCTION IF EXISTS agency.set_payment_terms(uuid,uuid,numeric,text,boolean,text);
--   DROP FUNCTION IF EXISTS agency.create_quote(uuid,uuid,uuid,jsonb);
--   DROP FUNCTION IF EXISTS agency.seed_launch_catalog(uuid);
--   DROP TYPE IF EXISTS agency.price_kind;
--   ALTER TABLE agency.offerings ADD COLUMN IF NOT EXISTS list_price_cents bigint CHECK (list_price_cents >= 0);
--   DELETE FROM identity.role_permissions WHERE permission_key = 'agency.catalog.manage';
--   DELETE FROM identity.permissions WHERE key = 'agency.catalog.manage';
-- ===========================================================================

alter table agency.offerings drop column if exists list_price_cents;

do $$ begin
  create type agency.price_kind as enum
    ('one_time','setup','monthly','annual','commission','deposit','custom_quote');
exception when duplicate_object then null; end $$;

create table if not exists agency.price_components (
  id             uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id      uuid not null references platform.tenants(id) on delete cascade,
  offering_id    uuid not null references agency.offerings(id) on delete cascade,
  kind           agency.price_kind not null,
  amount_cents   bigint check (amount_cents >= 0),
  percent        numeric(5,2) check (percent between 0 and 100),
  is_minimum     boolean not null default false,          -- "starting at"
  provisional    boolean not null default true,           -- CEO has not finalised it
  active         boolean not null default true,
  effective_from date not null default current_date,
  created_at     timestamptz not null default now(),
  -- Shape per kind: fixed-price kinds need an amount and no percent; a quote has
  -- neither; commission and deposit are EITHER an amount OR a percent, never both.
  constraint agency_price_shape check (
    (kind in ('one_time','setup','monthly','annual') and amount_cents is not null and percent is null)
    or (kind = 'custom_quote' and amount_cents is null and percent is null and not is_minimum)
    or (kind in ('commission','deposit') and ((amount_cents is null) <> (percent is null)))
  )
);
create index if not exists agency_price_offering_idx on agency.price_components (offering_id) where active;

create table if not exists agency.payment_terms (
  id                   uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id            uuid not null references platform.tenants(id) on delete cascade,
  offering_id          uuid not null references agency.offerings(id) on delete cascade,
  deposit_percent      numeric(5,2) check (deposit_percent between 0 and 100),   -- null = amount not yet decided
  balance_due          text not null check (balance_due in ('on_completion','upfront','monthly','none')),
  payment_before_start boolean not null default false,
  notes                text,
  created_at           timestamptz not null default now(),
  constraint agency_terms_one_per_offering unique (offering_id)
);

create table if not exists agency.quotes (
  id             uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id      uuid not null references platform.tenants(id) on delete cascade,
  company_id     uuid not null references agency.companies(id) on delete cascade,
  opportunity_id uuid references agency.opportunities(id) on delete set null,
  status         text not null default 'draft' check (status in ('draft','sent','accepted','declined','expired')),
  created_by     uuid references auth.users(id) on delete set null,
  created_at     timestamptz not null default now()
);
create table if not exists agency.quote_lines (
  id          uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id   uuid not null references platform.tenants(id) on delete cascade,
  quote_id    uuid not null references agency.quotes(id) on delete cascade,
  description text not null,
  kind        agency.price_kind not null,
  quantity    integer not null default 1 check (quantity > 0),
  amount_cents bigint not null check (amount_cents >= 0)
);

create trigger price_components_audit after insert or update or delete on agency.price_components for each row execute function audit.emit();
create trigger payment_terms_audit    after insert or update or delete on agency.payment_terms    for each row execute function audit.emit();
create trigger quotes_audit           after insert or update or delete on agency.quotes           for each row execute function audit.emit();

do $$
declare t text;
begin
  foreach t in array array['price_components','payment_terms','quotes','quote_lines'] loop
    execute format('alter table agency.%I enable row level security', t);
    execute format('alter table agency.%I force row level security', t);
    execute format('drop policy if exists %I on agency.%I', t || '_select', t);
    execute format($p$create policy %I on agency.%I for select to authenticated
      using (identity.has_permission(tenant_id, 'agency.company.read') or identity.is_platform_admin())$p$, t || '_select', t);
    execute format('grant select on agency.%I to authenticated', t);
  end loop;
end $$;

-- --- Write path -------------------------------------------------------------
create or replace function agency.save_offering(
  p_tenant uuid, p_key extensions.citext, p_name text, p_division agency.division,
  p_billing agency.billing_type, p_delivery_ready boolean default false, p_active boolean default false)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.catalog.manage') then
    raise exception 'insufficient privilege to manage the catalog' using errcode = 'insufficient_privilege';
  end if;
  insert into agency.offerings (tenant_id, key, name, division, billing_type, delivery_ready, active)
  values (p_tenant, p_key, p_name, p_division, p_billing, p_delivery_ready, p_active)
  on conflict (tenant_id, key) do update
    set name = excluded.name, division = excluded.division, billing_type = excluded.billing_type,
        delivery_ready = excluded.delivery_ready, active = excluded.active
  returning id into v_id;
  return v_id;
end; $$;

create or replace function agency.add_price_component(
  p_tenant uuid, p_offering uuid, p_kind agency.price_kind, p_amount_cents bigint default null,
  p_percent numeric default null, p_is_minimum boolean default false, p_provisional boolean default true)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.catalog.manage') then
    raise exception 'insufficient privilege to manage the catalog' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from agency.offerings where id = p_offering and tenant_id = p_tenant) then
    raise exception 'offering not found in this tenant' using errcode = 'no_data_found';
  end if;
  insert into agency.price_components (tenant_id, offering_id, kind, amount_cents, percent, is_minimum, provisional)
  values (p_tenant, p_offering, p_kind, p_amount_cents, p_percent, p_is_minimum, p_provisional)
  returning id into v_id;
  return v_id;
end; $$;

create or replace function agency.set_payment_terms(
  p_tenant uuid, p_offering uuid, p_deposit_percent numeric, p_balance_due text,
  p_payment_before_start boolean default false, p_notes text default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.catalog.manage') then
    raise exception 'insufficient privilege to manage the catalog' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from agency.offerings where id = p_offering and tenant_id = p_tenant) then
    raise exception 'offering not found in this tenant' using errcode = 'no_data_found';
  end if;
  insert into agency.payment_terms (tenant_id, offering_id, deposit_percent, balance_due, payment_before_start, notes)
  values (p_tenant, p_offering, p_deposit_percent, p_balance_due, p_payment_before_start, p_notes)
  on conflict (offering_id) do update
    set deposit_percent = excluded.deposit_percent, balance_due = excluded.balance_due,
        payment_before_start = excluded.payment_before_start, notes = excluded.notes
  returning id into v_id;
  return v_id;
end; $$;

-- p_lines: [{"description": "...", "kind": "one_time", "quantity": 1, "amount_cents": 99500}, ...]
create or replace function agency.create_quote(p_tenant uuid, p_company uuid, p_opportunity uuid, p_lines jsonb)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid; l jsonb;
begin
  if not identity.has_permission(p_tenant, 'agency.company.manage') then
    raise exception 'insufficient privilege to create quotes' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from agency.companies where id = p_company and tenant_id = p_tenant) then
    raise exception 'company not found in this tenant' using errcode = 'no_data_found';
  end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'a quote needs at least one line' using errcode = 'check_violation';
  end if;
  insert into agency.quotes (tenant_id, company_id, opportunity_id, created_by)
  values (p_tenant, p_company, p_opportunity, auth.uid()) returning id into v_id;
  for l in select * from jsonb_array_elements(p_lines) loop
    insert into agency.quote_lines (tenant_id, quote_id, description, kind, quantity, amount_cents)
    values (p_tenant, v_id, l->>'description', (l->>'kind')::agency.price_kind,
            coalesce((l->>'quantity')::int, 1), (l->>'amount_cents')::bigint);
  end loop;
  return v_id;
end; $$;

-- Loads the CEO's stated launch prices. PROVISIONAL and INACTIVE: nothing is advertised until
-- the owner reviews the prices and activates each offering.
create or replace function agency.seed_launch_catalog(p_tenant uuid)
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare o uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.catalog.manage') then
    raise exception 'insufficient privilege to manage the catalog' using errcode = 'insufficient_privilege';
  end if;

  o := agency.save_offering(p_tenant, 'website_standard', 'Standard website', 'web', 'one_time');
  perform agency.add_price_component(p_tenant, o, 'one_time', 99500);
  perform agency.set_payment_terms(p_tenant, o, 50, 'on_completion', false, '50% deposit, 50% on completion');
  o := agency.save_offering(p_tenant, 'website_hosting', 'Website hosting', 'web', 'recurring');
  perform agency.add_price_component(p_tenant, o, 'monthly', 4900);
  o := agency.save_offering(p_tenant, 'website_advanced', 'Advanced website functionality', 'web', 'one_time');
  perform agency.add_price_component(p_tenant, o, 'custom_quote');

  o := agency.save_offering(p_tenant, 'ai_automation_setup', 'AI and business automation: implementation', 'ai_automation', 'one_time');
  perform agency.add_price_component(p_tenant, o, 'one_time', 49500, null, true);
  o := agency.save_offering(p_tenant, 'ai_automation_monthly', 'AI and business automation: recurring service', 'ai_automation', 'recurring');
  perform agency.add_price_component(p_tenant, o, 'monthly', 14900, null, true);

  o := agency.save_offering(p_tenant, 'hscs_assessment', 'HSCS operational assessment', 'logistics_consulting', 'one_time');
  perform agency.add_price_component(p_tenant, o, 'one_time', 49500);
  perform agency.set_payment_terms(p_tenant, o, 100, 'upfront', true, 'Payment due before the assessment begins');
  o := agency.save_offering(p_tenant, 'hscs_project_consulting', 'HSCS project consulting', 'logistics_consulting', 'one_time');
  perform agency.add_price_component(p_tenant, o, 'one_time', 250000, null, true);
  perform agency.set_payment_terms(p_tenant, o, null, 'on_completion', false, 'Initial deposit required; amount to be set by the CEO');
  o := agency.save_offering(p_tenant, 'hscs_fractional_ops', 'HSCS fractional operations management', 'logistics_consulting', 'recurring');
  perform agency.add_price_component(p_tenant, o, 'monthly', 200000, null, true);

  o := agency.save_offering(p_tenant, 'driver_placement', 'Direct carrier driver placement', 'driver_recruitment', 'commission');
  perform agency.add_price_component(p_tenant, o, 'commission', 150000, null, true);
  return 9;
end; $$;

do $$
declare f text;
begin
  foreach f in array array[
    'agency.save_offering(uuid,extensions.citext,text,agency.division,agency.billing_type,boolean,boolean)',
    'agency.add_price_component(uuid,uuid,agency.price_kind,bigint,numeric,boolean,boolean)',
    'agency.set_payment_terms(uuid,uuid,numeric,text,boolean,text)',
    'agency.create_quote(uuid,uuid,uuid,jsonb)',
    'agency.seed_launch_catalog(uuid)']
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

insert into identity.permissions (key, description, scope) values
  ('agency.catalog.manage', 'Create and change offerings, prices and payment terms.', 'tenant')
on conflict (key) do nothing;
insert into identity.role_permissions (role_key, permission_key) values
  ('tenant_owner','agency.catalog.manage'),('tenant_admin','agency.catalog.manage')
on conflict do nothing;
