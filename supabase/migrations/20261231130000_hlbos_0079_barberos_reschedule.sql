-- ===========================================================================
-- hlbos_0079_barberos_reschedule -- move a booking, and make a retried booking
-- safe. NOT APPLIED anywhere by this repository change.
--
--   * barberos.reschedule_appointment moves the SAME row (same id, client, price
--     and length as quoted) in one statement, so there is no moment where the
--     old time is released and the new one is not yet held. Where it moved from
--     is kept as a 'barberos.appointment.rescheduled' event.
--   * the new time is given as the shop's wall-clock time, so no screen has to
--     do timezone arithmetic; a time the clocks skip is refused.
--   * barberos.book_appointment returns the existing id when the identical
--     booking (client, barber, service, start) is submitted again.
--
-- Nothing here sends or queues a message to anybody.
--
-- rollback:
--   DROP FUNCTION IF EXISTS public.barberos_reschedule(uuid, timestamp, uuid);
--   DROP FUNCTION IF EXISTS barberos.reschedule_appointment(uuid, timestamp, uuid);
--   re-run the barberos.book_appointment definition from hlbos_0072.
-- ===========================================================================

create or replace function barberos.book_appointment(
  p_tenant uuid, p_client uuid, p_barber uuid, p_service bigint,
  p_starts_at timestamptz, p_notes text default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare
  v_tz text; v_id uuid; v_dur int; v_svc_name text; v_price int;
  v_ends timestamptz; v_date date; v_starts time; v_ends_t time;
  v_lead int; v_max int; v_active boolean; v_barber text;
  v_barber_tenant uuid; v_client_tenant uuid;
begin
  if not identity.has_permission(p_tenant, 'barberos.booking.manage') then
    raise exception 'insufficient privilege to take a booking for this shop'
      using errcode = 'insufficient_privilege';
  end if;

  select s.timezone into v_tz from barberos.shops s where s.tenant_id = p_tenant;
  if v_tz is null then
    raise exception 'there is no shop record for this tenant' using errcode = 'no_data_found';
  end if;

  select c.tenant_id into v_client_tenant from barberos.clients c where c.id = p_client;
  if v_client_tenant is null then
    raise exception 'client % does not exist', p_client using errcode = 'no_data_found';
  end if;
  -- The same rule the visit record keeps: one shop's customer cannot end up in
  -- another shop's book.
  if v_client_tenant <> p_tenant then
    raise exception 'client % belongs to a different shop', p_client
      using errcode = 'check_violation';
  end if;

  select b.tenant_id, b.display_name, b.active
    into v_barber_tenant, v_barber, v_active
    from barberos.barbers b where b.id = p_barber;
  if v_barber_tenant is null or v_barber_tenant <> p_tenant then
    raise exception 'barber % does not work at this shop', p_barber
      using errcode = 'check_violation';
  end if;
  if not v_active then
    raise exception '% is not currently taking appointments', v_barber
      using errcode = 'check_violation';
  end if;

  select sv.name, sv.duration_minutes, sv.price_cents
    into v_svc_name, v_dur, v_price
    from barberos.site_services sv
   where sv.id = p_service and sv.tenant_id = p_tenant;
  if v_svc_name is null then
    raise exception 'service % is not one of this shop''s services', p_service
      using errcode = 'no_data_found';
  end if;
  -- A service with no duration cannot be given a slot without inventing one,
  -- and an invented length is a queue that runs late every single day.
  if v_dur is null then
    raise exception 'the service "%" has no duration recorded, so it cannot be booked until the shop says how long it takes', v_svc_name
      using errcode = 'check_violation';
  end if;

  -- A retry of a booking that already succeeded (a double tap, a dropped
  -- response) is the same appointment, not a clash with somebody else. Checked
  -- before the time rules, which the retry may now be too late to pass.
  select a.id into v_id from barberos.appointments a
   where a.tenant_id = p_tenant and a.client_id = p_client and a.barber_id = p_barber
     and a.service_id = p_service and a.starts_at = p_starts_at and a.status = 'booked';
  if v_id is not null then return v_id; end if;

  select coalesce(bs.lead_time_minutes, 0), coalesce(bs.max_days_ahead, 60)
    into v_lead, v_max
    from (select p_tenant as t) x
    left join barberos.booking_settings bs on bs.tenant_id = x.t;

  if p_starts_at < now() + make_interval(mins => v_lead) then
    if v_lead = 0 then
      raise exception 'that time has already passed' using errcode = 'check_violation';
    else
      raise exception 'this shop takes bookings at least % minutes ahead', v_lead
        using errcode = 'check_violation';
    end if;
  end if;
  if p_starts_at > now() + make_interval(days => v_max) then
    raise exception 'this book is only open % days ahead', v_max
      using errcode = 'check_violation';
  end if;

  v_ends := p_starts_at + make_interval(mins => v_dur);
  v_date := (p_starts_at at time zone v_tz)::date;

  select h.starts_at, h.ends_at into v_starts, v_ends_t
    from barberos.barber_hours h
   where h.barber_id = p_barber
     and h.day_of_week = extract(dow from v_date)::smallint;
  if v_starts is null then
    raise exception '% does not work on %s', v_barber, btrim(to_char(v_date, 'Day'))
      using errcode = 'check_violation';
  end if;
  if p_starts_at < (v_date + v_starts) at time zone v_tz
     or v_ends > (v_date + v_ends_t) at time zone v_tz then
    raise exception 'that time is outside %''s working hours on that day', v_barber
      using errcode = 'check_violation';
  end if;

  if exists (select 1 from barberos.barber_time_off t
              where t.barber_id = p_barber and t.on_date = v_date
                and (t.starts_at is null
                     or tstzrange((v_date + t.starts_at) at time zone v_tz,
                                  (v_date + t.ends_at)   at time zone v_tz)
                         && tstzrange(p_starts_at, v_ends))) then
    raise exception '% is not available at that time', v_barber
      using errcode = 'check_violation';
  end if;

  begin
    insert into barberos.appointments (
      tenant_id, client_id, barber_id, service_id, service_name,
      price_cents, duration_minutes, starts_at, ends_at, notes, created_by)
    values (
      p_tenant, p_client, p_barber, p_service, v_svc_name,
      v_price, v_dur, p_starts_at, v_ends, p_notes, auth.uid())
    returning id into v_id;
  exception when exclusion_violation then
    -- The constraint did its job; this turns it into a sentence a person can
    -- act on instead of a Postgres error about a gist index.
    -- Unless what it collided with is this very booking, sent twice at once.
    select a.id into v_id from barberos.appointments a
     where a.tenant_id = p_tenant and a.client_id = p_client and a.barber_id = p_barber
       and a.service_id = p_service and a.starts_at = p_starts_at and a.status = 'booked';
    if v_id is not null then return v_id; end if;
    raise exception '% is already booked at that time', v_barber
      using errcode = 'exclusion_violation';
  end;

  return v_id;
end; $$;

create or replace function barberos.reschedule_appointment(
  p_id uuid, p_local_start timestamp, p_barber uuid default null)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  v_a barberos.appointments%rowtype; v_tz text; v_barber uuid; v_name text;
  v_active boolean; v_barber_tenant uuid; v_start timestamptz; v_ends timestamptz;
  v_date date; v_starts time; v_ends_t time; v_lead int; v_max int;
begin
  select * into v_a from barberos.appointments a where a.id = p_id;
  if v_a.id is null then
    raise exception 'appointment % does not exist', p_id using errcode = 'no_data_found';
  end if;
  if not identity.has_permission(v_a.tenant_id, 'barberos.booking.manage') then
    raise exception 'insufficient privilege to move this appointment'
      using errcode = 'insufficient_privilege';
  end if;
  -- Locked only once the caller is known to be allowed to, then re-read.
  select * into v_a from barberos.appointments a where a.id = p_id for update;

  if v_a.status <> 'booked' then
    raise exception 'that appointment is %, so it cannot be moved', v_a.status
      using errcode = 'check_violation';
  end if;

  select s.timezone into v_tz from barberos.shops s where s.tenant_id = v_a.tenant_id;
  if p_local_start is null then
    raise exception 'say what time to move it to' using errcode = 'check_violation';
  end if;
  v_start := p_local_start at time zone v_tz;
  if (v_start at time zone v_tz) <> p_local_start then
    raise exception 'that time does not exist on that day because the clocks change'
      using errcode = 'check_violation';
  end if;
  v_barber := coalesce(p_barber, v_a.barber_id);

  -- Asking for where it already is changes nothing, so a retry is harmless.
  if v_start = v_a.starts_at and v_barber = v_a.barber_id then return false; end if;

  -- A time that has gone is history: it is completed or a no-show, not moved.
  if v_a.ends_at <= now() then
    raise exception 'that appointment''s time has passed, so record what happened and book a new one'
      using errcode = 'check_violation';
  end if;

  select b.tenant_id, b.display_name, b.active
    into v_barber_tenant, v_name, v_active
    from barberos.barbers b where b.id = v_barber;
  if v_barber_tenant is null or v_barber_tenant <> v_a.tenant_id then
    raise exception 'barber % does not work at this shop', v_barber
      using errcode = 'check_violation';
  end if;
  if not v_active then
    raise exception '% is not currently taking appointments', v_name
      using errcode = 'check_violation';
  end if;

  select coalesce(bs.lead_time_minutes, 0), coalesce(bs.max_days_ahead, 60)
    into v_lead, v_max
    from (select v_a.tenant_id as t) x
    left join barberos.booking_settings bs on bs.tenant_id = x.t;
  if v_start < now() + make_interval(mins => v_lead) then
    if v_lead = 0 then
      raise exception 'that time has already passed' using errcode = 'check_violation';
    end if;
    raise exception 'this shop takes bookings at least % minutes ahead', v_lead
      using errcode = 'check_violation';
  end if;
  if v_start > now() + make_interval(days => v_max) then
    raise exception 'this book is only open % days ahead', v_max
      using errcode = 'check_violation';
  end if;

  -- The length that was quoted, not whatever the service list says today.
  v_ends := v_start + make_interval(mins => v_a.duration_minutes);
  v_date := p_local_start::date;

  select h.starts_at, h.ends_at into v_starts, v_ends_t
    from barberos.barber_hours h
   where h.barber_id = v_barber
     and h.day_of_week = extract(dow from v_date)::smallint;
  if v_starts is null then
    raise exception '% does not work on %s', v_name, btrim(to_char(v_date, 'Day'))
      using errcode = 'check_violation';
  end if;
  if v_start < (v_date + v_starts) at time zone v_tz
     or v_ends > (v_date + v_ends_t) at time zone v_tz then
    raise exception 'that time is outside %''s working hours on that day', v_name
      using errcode = 'check_violation';
  end if;
  if exists (select 1 from barberos.barber_time_off t
              where t.barber_id = v_barber and t.on_date = v_date
                and (t.starts_at is null
                     or tstzrange((v_date + t.starts_at) at time zone v_tz,
                                  (v_date + t.ends_at)   at time zone v_tz)
                         && tstzrange(v_start, v_ends))) then
    raise exception '% is not available at that time', v_name
      using errcode = 'check_violation';
  end if;

  begin
    update barberos.appointments
       set starts_at = v_start, ends_at = v_ends, barber_id = v_barber
     where id = p_id;
  exception when exclusion_violation then
    raise exception '% is already booked at that time', v_name
      using errcode = 'exclusion_violation';
  end;

  perform events.emit('barberos.appointment.rescheduled', v_a.tenant_id,
    jsonb_build_object('appointment', p_id,
      'from', v_a.starts_at, 'from_barber', v_a.barber_id,
      'to', v_start, 'to_barber', v_barber, 'by', auth.uid()));
  return true;
end; $$;
comment on function barberos.reschedule_appointment(uuid, timestamp, uuid) is
  'Move a booked appointment to a shop-local time, keeping its id, client, quoted price and length. False when it is already there.';
revoke all on function barberos.reschedule_appointment(uuid, timestamp, uuid) from public, anon;
grant execute on function barberos.reschedule_appointment(uuid, timestamp, uuid) to authenticated;

create or replace function public.barberos_reschedule(
  p_id uuid, p_local_start timestamp, p_barber uuid default null)
returns boolean language sql volatile security invoker set search_path = '' as $$
  select barberos.reschedule_appointment(p_id, p_local_start, p_barber) $$;
revoke all on function public.barberos_reschedule(uuid, timestamp, uuid) from public, anon;
grant execute on function public.barberos_reschedule(uuid, timestamp, uuid) to authenticated;
