-- ===========================================================================
-- hlbos_0082_salon_staff_logins -- tie a stylist to a staff member's login.
-- NOT APPLIED anywhere by this repository change.
--
-- Without the link a non-manager sees no appointments. Only an owner or admin
-- (salon.settings.manage) may link or unlink. The login is chosen by MEMBERSHIP
-- of the same salon, so another business's people cannot be named. A link is
-- never silently moved: unlink first. Appointments are not touched, and every
-- change to salon.stylists is already written to the audit log.
--
-- Also closes the other way in: salon.add_stylist accepted a login from anyone
-- holding salon.catalog.manage (which includes managers).
--
-- rollback: drop public.salon_staff_logins, salon_link_stylist_login,
--   salon_unlink_stylist_login and salon.staff_logins, link_stylist_login,
--   unlink_stylist_login, _can_be_stylist; restore salon.add_stylist from 0078.
-- ===========================================================================

-- an active member of THIS salon whose role lets them work their own appointments
create or replace function salon._can_be_stylist(p_tenant uuid, p_membership uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from identity.memberships m
      join identity.membership_roles mr on mr.membership_id = m.id
      join identity.role_permissions rp on rp.role_key = mr.role_key
     where m.id = p_membership and m.tenant_id = p_tenant and m.status = 'active'
       and lower(rp.permission_key::text) = 'salon.appointment.update') $$;
revoke all on function salon._can_be_stylist(uuid, uuid) from public, anon, authenticated;

create or replace function salon.staff_logins(p_tenant uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon._gate(p_tenant, 'salon.stylists', 'salon.settings.manage');
  return coalesce((
    select jsonb_agg(jsonb_build_object('membershipId', m.id, 'email', u.email,
        'stylistId', st.id, 'eligible', salon._can_be_stylist(p_tenant, m.id)) order by u.email, m.id)
      from identity.memberships m
      join auth.users u on u.id = m.user_id
      left join salon.stylists st on st.tenant_id = m.tenant_id and st.user_id = m.user_id
     where m.tenant_id = p_tenant
       -- a linked login stays listed after it stops being eligible, so it can be unlinked
       and (st.id is not null or salon._can_be_stylist(p_tenant, m.id))), '[]'::jsonb);
end; $$;

-- false when that login is already the one linked
create or replace function salon.link_stylist_login(p_tenant uuid, p_stylist uuid, p_membership uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare v_user uuid; v_current uuid;
begin
  perform salon._gate(p_tenant, 'salon.stylists', 'salon.settings.manage');
  perform salon._lock(p_tenant);
  select st.user_id into v_current from salon.stylists st where st.id = p_stylist and st.tenant_id = p_tenant for update;
  if not found then raise exception 'stylist not found in this salon' using errcode = 'no_data_found'; end if;
  if not salon._can_be_stylist(p_tenant, p_membership) then
    raise exception 'that login is not an active staff member of this salon' using errcode = 'foreign_key_violation'; end if;
  select m.user_id into v_user from identity.memberships m where m.id = p_membership and m.tenant_id = p_tenant;
  if v_current = v_user then return false; end if;
  if v_current is not null then
    raise exception 'that stylist already has a login; unlink it first' using errcode = 'object_not_in_prerequisite_state'; end if;
  if exists (select 1 from salon.stylists st where st.tenant_id = p_tenant and st.user_id = v_user) then
    raise exception 'that login already belongs to another stylist; unlink it there first' using errcode = 'unique_violation'; end if;
  update salon.stylists set user_id = v_user where id = p_stylist and tenant_id = p_tenant;
  return true;
end; $$;

-- false when there was no login to remove
create or replace function salon.unlink_stylist_login(p_tenant uuid, p_stylist uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare v_current uuid;
begin
  perform salon._gate(p_tenant, 'salon.stylists', 'salon.settings.manage');
  perform salon._lock(p_tenant);
  select st.user_id into v_current from salon.stylists st where st.id = p_stylist and st.tenant_id = p_tenant for update;
  if not found then raise exception 'stylist not found in this salon' using errcode = 'no_data_found'; end if;
  if v_current is null then return false; end if;
  update salon.stylists set user_id = null where id = p_stylist and tenant_id = p_tenant;
  return true;
end; $$;

create or replace function salon.add_stylist(p_tenant uuid, p_name text, p_user uuid default null, p_model salon.stylist_model default 'employee',
  p_chair_rent_cents integer default 0, p_service_ids uuid[] default '{}') returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare v uuid; v_op salon.operating_model; sid uuid;
begin
  perform salon._gate(p_tenant, 'salon.stylists', 'salon.catalog.manage');
  select s.operating_model into v_op from salon.settings s where s.tenant_id = p_tenant;
  if v_op is null then raise exception 'configure the salon before adding stylists' using errcode = 'object_not_in_prerequisite_state'; end if;
  if v_op <> 'mixed' and p_model::text <> v_op::text then raise exception 'this salon operates as % but the stylist is %', v_op, p_model using errcode = 'check_violation'; end if;
  if p_model = 'employee' and p_chair_rent_cents <> 0 then raise exception 'employees do not pay chair rent' using errcode = 'check_violation'; end if;
  if p_user is not null then
    -- a login decides whose appointments someone sees: owner or admin only
    perform salon._gate(p_tenant, 'salon.stylists', 'salon.settings.manage');
    if not exists (select 1 from identity.memberships m where m.tenant_id = p_tenant and m.user_id = p_user and salon._can_be_stylist(p_tenant, m.id)) then
      raise exception 'user is not an active staff member of this tenant' using errcode = 'foreign_key_violation'; end if;
  end if;
  insert into salon.stylists (tenant_id, user_id, display_name, model, chair_rent_cents) values (p_tenant, p_user, btrim(p_name), p_model, p_chair_rent_cents) returning id into v;
  foreach sid in array coalesce(p_service_ids, '{}') loop
    if not exists (select 1 from salon.services s where s.id = sid and s.tenant_id = p_tenant) then raise exception 'service % not found in this tenant', sid using errcode = 'no_data_found'; end if;
    insert into salon.stylist_services (tenant_id, stylist_id, service_id) values (p_tenant, v, sid);
  end loop;
  return v;
end; $$;

create or replace function public.salon_staff_logins(p_tenant uuid) returns jsonb language sql stable security invoker set search_path = '' as $$
  select salon.staff_logins(p_tenant) $$;
create or replace function public.salon_link_stylist_login(p_tenant uuid, p_stylist uuid, p_membership uuid) returns boolean
language sql volatile security invoker set search_path = '' as $$
  select salon.link_stylist_login(p_tenant, p_stylist, p_membership) $$;
create or replace function public.salon_unlink_stylist_login(p_tenant uuid, p_stylist uuid) returns boolean
language sql volatile security invoker set search_path = '' as $$
  select salon.unlink_stylist_login(p_tenant, p_stylist) $$;

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'public' and p.proname in ('salon_staff_logins','salon_link_stylist_login','salon_unlink_stylist_login'))
       or (n.nspname = 'salon' and p.proname in ('staff_logins','link_stylist_login','unlink_stylist_login','add_stylist')) loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
