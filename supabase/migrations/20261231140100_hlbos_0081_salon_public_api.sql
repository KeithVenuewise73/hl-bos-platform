-- ===========================================================================
-- hlbos_0081_salon_public_api -- what a salon screen needs, reachable through
-- the API. NOT APPLIED anywhere by this repository change.
--
-- PostgREST exposes `public` only. Each public.salon_* function is a SECURITY
-- INVOKER pass-through; every check stays in the salon.* function it calls:
-- signed in -> member of this salon -> module licensed -> permission.
-- Times typed on a screen are the salon's wall clock, so no screen does
-- timezone arithmetic.
--
-- rollback: drop the public.salon_* functions and salon.my_salons, board,
--   day_book, move_appointment.
-- ===========================================================================
create or replace function salon.my_salons() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'tenantId', t.id, 'name', coalesce(s.display_name, t.name), 'configured', s.tenant_id is not null,
      'model', coalesce(s.operating_model, 'employee'), 'timezone', salon._tz(t.id),
      'booking', entitlements.module_is_active(t.id, 'salon.booking') and entitlements.module_is_active(t.id, 'salon.stylists'),
      'notices', entitlements.module_is_active(t.id, 'salon.notifications'),
      'can', jsonb_build_object(
        'setup', identity.has_permission(t.id, 'salon.settings.manage'),
        'catalog', identity.has_permission(t.id, 'salon.catalog.manage'),
        'book', identity.has_permission(t.id, 'salon.appointment.create'))
    ) order by t.name), '[]'::jsonb)
    from platform.tenants t left join salon.settings s on s.tenant_id = t.id
   where auth.uid() is not null and identity.is_member(t.id) and entitlements.module_is_active(t.id, 'salon.core') $$;

-- services, stylists and their weekly hours. No chair rent and no customer data.
create or replace function salon.board(p_tenant uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon._gate(p_tenant, 'salon.core');
  if not (identity.has_permission(p_tenant, 'salon.appointment.create') or identity.has_permission(p_tenant, 'salon.catalog.manage')) then
    raise exception 'insufficient privilege' using errcode = 'insufficient_privilege'; end if;
  return jsonb_build_object(
    'services', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'minutes', s.duration_min, 'priceCents', s.price_cents) order by s.name)
      from salon.services s where s.tenant_id = p_tenant and s.active), '[]'::jsonb),
    'stylists', coalesce((select jsonb_agg(jsonb_build_object('id', st.id, 'name', st.display_name,
        'serviceIds', coalesce((select jsonb_agg(x.service_id) from salon.stylist_services x where x.stylist_id = st.id), '[]'::jsonb),
        'hours', coalesce((select jsonb_agg(jsonb_build_object('weekday', a.weekday, 'start', to_char(a.start_time, 'HH24:MI'), 'end', to_char(a.end_time, 'HH24:MI')) order by a.weekday, a.start_time)
           from salon.availability a where a.stylist_id = st.id), '[]'::jsonb)) order by st.display_name)
      from salon.stylists st where st.tenant_id = p_tenant and st.active), '[]'::jsonb));
end; $$;

-- one salon-local day. Managers see everyone; a stylist sees their own.
create or replace function salon.day_book(p_tenant uuid, p_date date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_all boolean; v_tz text; v_date date;
begin
  perform salon._gate(p_tenant, 'salon.booking');
  v_all := identity.has_permission(p_tenant, 'salon.appointment.manage');
  if not v_all and not identity.has_permission(p_tenant, 'salon.appointment.update') then raise exception 'insufficient privilege' using errcode = 'insufficient_privilege'; end if;
  v_tz := salon._tz(p_tenant);
  v_date := coalesce(p_date, (now() at time zone v_tz)::date);
  return jsonb_build_object('date', v_date, 'appointments', coalesce((
    select jsonb_agg(jsonb_build_object('id', a.id, 'time', to_char(a.starts_at at time zone v_tz, 'HH24:MI'), 'status', a.status,
        'customer', c.full_name, 'service', sv.name, 'serviceId', a.service_id, 'stylist', st.display_name, 'stylistId', a.stylist_id,
        'reason', a.cancel_reason) order by a.starts_at)
      from salon.appointments a join salon.customers c on c.id = a.customer_id join salon.services sv on sv.id = a.service_id join salon.stylists st on st.id = a.stylist_id
     where a.tenant_id = p_tenant and a.starts_at >= v_date::timestamp at time zone v_tz and a.starts_at < (v_date + 1)::timestamp at time zone v_tz
       and (v_all or st.user_id = auth.uid())), '[]'::jsonb));
end; $$;

-- move to a salon-local time. False when it is already there.
create or replace function salon.move_appointment(p_tenant uuid, p_appt uuid, p_local_start timestamp, p_stylist uuid default null) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare v_tz text; v_start timestamptz; v_before integer;
begin
  perform salon._gate(p_tenant, 'salon.booking');
  v_tz := salon._tz(p_tenant);
  v_start := p_local_start at time zone v_tz;
  if (v_start at time zone v_tz) <> p_local_start then
    raise exception 'the clocks skip that time on that day' using errcode = 'invalid_parameter_value'; end if;
  select a.reschedules into v_before from salon.appointments a where a.id = p_appt and a.tenant_id = p_tenant for update;
  perform salon.reschedule_appointment(p_tenant, p_appt, v_start, p_stylist);
  return (select a.reschedules > v_before from salon.appointments a where a.id = p_appt);
end; $$;

create or replace function public.salon_my_salons() returns jsonb language sql stable security invoker set search_path = '' as $$
  select salon.my_salons() $$;
create or replace function public.salon_board(p_tenant uuid) returns jsonb language sql stable security invoker set search_path = '' as $$
  select salon.board(p_tenant) $$;
create or replace function public.salon_day(p_tenant uuid, p_date date default null) returns jsonb language sql stable security invoker set search_path = '' as $$
  select salon.day_book(p_tenant, p_date) $$;
create or replace function public.salon_slots(p_tenant uuid, p_service uuid, p_stylist uuid, p_date date) returns jsonb language sql stable security invoker set search_path = '' as $$
  select salon.available_slots(p_tenant, p_service, p_stylist, p_date) $$;
create or replace function public.salon_book(p_tenant uuid, p_service uuid, p_stylist uuid, p_starts_at timestamptz,
  p_customer_name text, p_customer_email text default null, p_customer_phone text default null, p_idempotency_key text default null)
returns uuid language sql volatile security invoker set search_path = '' as $$
  select salon.book_appointment(p_tenant, p_service, p_stylist, p_starts_at, p_customer_name, p_customer_email, p_customer_phone, p_idempotency_key) $$;
create or replace function public.salon_move(p_tenant uuid, p_appt uuid, p_local_start timestamp, p_stylist uuid default null)
returns boolean language sql volatile security invoker set search_path = '' as $$
  select salon.move_appointment(p_tenant, p_appt, p_local_start, p_stylist) $$;
create or replace function public.salon_cancel(p_tenant uuid, p_appt uuid, p_reason text default null) returns void language sql volatile security invoker set search_path = '' as $$
  select salon.cancel_appointment(p_tenant, p_appt, p_reason) $$;
create or replace function public.salon_complete(p_tenant uuid, p_appt uuid) returns void language sql volatile security invoker set search_path = '' as $$
  select salon.complete_appointment(p_tenant, p_appt) $$;
create or replace function public.salon_configure(p_tenant uuid, p_display_name text, p_model text, p_timezone text) returns void
language sql volatile security invoker set search_path = '' as $$
  select salon.configure_salon(p_tenant, p_display_name, p_model::salon.operating_model, p_timezone) $$;
create or replace function public.salon_add_service(p_tenant uuid, p_name text, p_minutes integer, p_price_cents integer) returns uuid
language sql volatile security invoker set search_path = '' as $$
  select salon.add_service(p_tenant, p_name, p_minutes, p_price_cents) $$;
create or replace function public.salon_add_stylist(p_tenant uuid, p_name text, p_service_ids uuid[], p_model text default 'employee', p_chair_rent_cents integer default 0)
returns uuid language sql volatile security invoker set search_path = '' as $$
  select salon.add_stylist(p_tenant, p_name, null, p_model::salon.stylist_model, p_chair_rent_cents, p_service_ids) $$;
create or replace function public.salon_set_availability(p_tenant uuid, p_stylist uuid, p_windows jsonb) returns integer
language sql volatile security invoker set search_path = '' as $$
  select salon.set_availability(p_tenant, p_stylist, p_windows) $$;

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'public' and p.proname ~ '^salon_') or (n.nspname = 'salon' and p.proname in ('my_salons','board','day_book','move_appointment')) loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
