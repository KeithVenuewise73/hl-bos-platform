-- ===========================================================================
-- hlbos_0080_salon_booking_fixes -- three SalonOS defects. NOT APPLIED anywhere
-- by this repository change.
--
--   * two identical bookings arriving together give one appointment, not an
--     error: writes that create a customer or a booking take turns per salon,
--     and the identical booking is recognised with or without a request key.
--   * every real move queues its own "rescheduled" notice; asking for the time
--     the appointment already has changes and queues nothing.
--   * a clash is refused in words a salon can read (still SQLSTATE 23P01).
--   * a shared phone or email no longer renames anyone. A booking reuses a
--     customer only when the name AND a contact match; otherwise it is a new
--     record. So contacts are no longer unique within a salon.
--
-- No existing row is rewritten or removed.
--
-- rollback: re-run salon._upsert_customer, _notify, book_appointment and
--   reschedule_appointment from hlbos_0078; drop column
--   salon.appointments.reschedules; recreate customers_email_unique and
--   customers_phone_unique (fails once two customers share a contact).
-- ===========================================================================
drop index if exists salon.customers_email_unique;
drop index if exists salon.customers_phone_unique;
create index if not exists customers_email_idx on salon.customers (tenant_id, email) where email is not null;
create index if not exists customers_phone_idx on salon.customers (tenant_id, phone) where phone is not null;

alter table salon.appointments add column if not exists reschedules integer not null default 0;

-- Held to the end of the transaction; re-entrant within it.
create or replace function salon._lock(p_tenant uuid) returns void language sql volatile security definer set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended('salon.book:' || p_tenant::text, 0)) $$;
revoke all on function salon._lock(uuid) from public, anon, authenticated;

create or replace function salon._name_key(p_name text) returns text language sql immutable set search_path = '' as $$
  select lower(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g')) $$;
revoke all on function salon._name_key(text) from public, anon, authenticated;

create or replace function salon._upsert_customer(p_tenant uuid, p_name text, p_email text, p_phone text) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid; v_email text := nullif(lower(btrim(coalesce(p_email, ''))), ''); v_phone text := nullif(regexp_replace(coalesce(p_phone, ''), '[\s().-]', '', 'g'), '');
begin
  if p_name is null or btrim(p_name) = '' then raise exception 'customer name is required' using errcode = 'invalid_parameter_value'; end if;
  if v_email is null and v_phone is null then raise exception 'an email or phone number is required' using errcode = 'invalid_parameter_value'; end if;
  perform salon._lock(p_tenant);
  select c.id into v_id from salon.customers c
   where c.tenant_id = p_tenant and salon._name_key(c.full_name) = salon._name_key(p_name)
     and ((v_email is not null and lower(c.email::text) = v_email) or (v_phone is not null and c.phone = v_phone))
   order by c.created_at, c.id limit 1;
  if v_id is null then
    insert into salon.customers (tenant_id, full_name, email, phone) values (p_tenant, btrim(p_name), v_email::extensions.citext, v_phone) returning id into v_id;
  else
    update salon.customers set email = coalesce(email, v_email::extensions.citext), phone = coalesce(phone, v_phone), updated_at = now() where id = v_id;
  end if;
  return v_id;
end; $$;
revoke all on function salon._upsert_customer(uuid, text, text, text) from public, anon, authenticated;

create or replace function salon._notify(p_tenant uuid, p_appt uuid, p_event text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare r record; v_tz text := salon._tz(p_tenant);
begin
  if not entitlements.module_is_active(p_tenant, 'salon.notifications') then return; end if;   -- not licensed: booking still works, nothing is queued
  select a.starts_at, a.reschedules, c.full_name, c.email, sv.name as service, st.display_name as stylist into r
    from salon.appointments a join salon.customers c on c.id = a.customer_id join salon.services sv on sv.id = a.service_id join salon.stylists st on st.id = a.stylist_id
   where a.id = p_appt;
  if r.email is null then return; end if;
  perform comms.enqueue_internal(p_tenant, 'salon', 'email', ('salon_booking_' || p_event)::extensions.citext, 1, r.email,
    jsonb_build_object('customer_name', r.full_name, 'service', r.service, 'stylist', r.stylist, 'when', to_char(r.starts_at at time zone v_tz, 'Dy Mon DD, HH12:MI AM')),
    -- the move count, not only the time: A -> B -> A -> B is four different events
    ('salon-' || p_appt::text || '-' || p_event || '-' || r.reschedules::text)::extensions.citext);
end; $$;
revoke all on function salon._notify(uuid, uuid, text) from public, anon, authenticated;

create or replace function salon.book_appointment(p_tenant uuid, p_service uuid, p_stylist uuid, p_starts_at timestamptz,
  p_customer_name text, p_customer_email text default null, p_customer_phone text default null, p_idempotency_key text default null) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare v_dur integer; v_price integer; v_cust uuid; v_id uuid;
  v_email text := nullif(lower(btrim(coalesce(p_customer_email, ''))), ''); v_phone text := nullif(regexp_replace(coalesce(p_customer_phone, ''), '[\s().-]', '', 'g'), '');
begin
  perform salon._gate(p_tenant, 'salon.booking', 'salon.appointment.create');
  perform salon._lock(p_tenant);
  if p_idempotency_key is not null then
    select a.id into v_id from salon.appointments a where a.tenant_id = p_tenant and a.idempotency_key = p_idempotency_key;
    if found then return v_id; end if;
  end if;
  -- the identical booking (same person, stylist, service and start) is a retry
  select a.id into v_id from salon.appointments a join salon.customers c on c.id = a.customer_id
   where a.tenant_id = p_tenant and a.status = 'booked' and a.stylist_id = p_stylist and a.service_id = p_service and a.starts_at = p_starts_at
     and salon._name_key(c.full_name) = salon._name_key(p_customer_name)
     and ((v_email is not null and lower(c.email::text) = v_email) or (v_phone is not null and c.phone = v_phone));
  if found then return v_id; end if;
  select s.duration_min, s.price_cents into v_dur, v_price from salon.services s where s.id = p_service and s.tenant_id = p_tenant and s.active;
  if v_dur is null then raise exception 'service not found or inactive' using errcode = 'no_data_found'; end if;
  if not exists (select 1 from salon.stylist_services x join salon.stylists st on st.id = x.stylist_id where x.stylist_id = p_stylist and x.service_id = p_service and x.tenant_id = p_tenant and st.active) then
    raise exception 'that stylist does not offer that service' using errcode = 'no_data_found'; end if;
  perform salon._assert_slot(p_tenant, p_stylist, p_starts_at, p_starts_at + make_interval(mins => v_dur));
  v_cust := salon._upsert_customer(p_tenant, p_customer_name, p_customer_email, p_customer_phone);
  begin
  insert into salon.appointments (tenant_id, customer_id, stylist_id, service_id, starts_at, ends_at, price_cents, idempotency_key, created_by)
  values (p_tenant, v_cust, p_stylist, p_service, p_starts_at, p_starts_at + make_interval(mins => v_dur), v_price, p_idempotency_key, auth.uid())
  returning id into v_id;       -- the exclusion constraint rejects an overlapping booking for the same stylist (23P01)
  exception when exclusion_violation then
    raise exception 'that stylist is already booked at that time' using errcode = 'exclusion_violation';
  end;
  perform salon._notify(p_tenant, v_id, 'confirmed');
  perform events.emit('salon.appointment.booked', p_tenant, jsonb_build_object('appointment', v_id));
  return v_id;
end; $$;

create or replace function salon.reschedule_appointment(p_tenant uuid, p_appt uuid, p_new_start timestamptz, p_new_stylist uuid default null) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare a salon.appointments%rowtype; v_dur integer; v_stylist uuid;
begin
  perform salon._gate(p_tenant, 'salon.booking');
  select * into a from salon.appointments x where x.id = p_appt and x.tenant_id = p_tenant for update;
  if not found then raise exception 'appointment not found in this tenant' using errcode = 'no_data_found'; end if;
  perform salon._assert_can_act(p_tenant, a.stylist_id);
  if a.status <> 'booked' then raise exception 'only a booked appointment can be rescheduled (status is %)', a.status using errcode = 'invalid_parameter_value'; end if;
  v_stylist := coalesce(p_new_stylist, a.stylist_id);
  if v_stylist = a.stylist_id and p_new_start = a.starts_at then return; end if;   -- a repeated request
  if v_stylist <> a.stylist_id then
    perform salon._assert_can_act(p_tenant, v_stylist);
    if not exists (select 1 from salon.stylist_services x join salon.stylists st on st.id = x.stylist_id where x.stylist_id = v_stylist and x.service_id = a.service_id and x.tenant_id = p_tenant and st.active) then
      raise exception 'that stylist does not offer that service' using errcode = 'no_data_found'; end if;
  end if;
  -- the length that was quoted, not whatever the service list says today
  v_dur := (extract(epoch from (a.ends_at - a.starts_at)) / 60)::integer;
  perform salon._assert_slot(p_tenant, v_stylist, p_new_start, p_new_start + make_interval(mins => v_dur));
  begin
    update salon.appointments set starts_at = p_new_start, ends_at = p_new_start + make_interval(mins => v_dur), stylist_id = v_stylist, reschedules = reschedules + 1 where id = p_appt;
  exception when exclusion_violation then
    raise exception 'that stylist is already booked at that time' using errcode = 'exclusion_violation';
  end;
  perform salon._notify(p_tenant, p_appt, 'rescheduled');
  perform events.emit('salon.appointment.rescheduled', p_tenant, jsonb_build_object('appointment', p_appt));
end; $$;
