-- ===========================================================================
-- hlbos_0083_salon_staff_invites -- staff invitations with hand-delivered links,
-- and narrower customer history.
-- NOT APPLIED anywhere by this repository change.
--
-- Uses identity.invitations and identity.accept_invitation() from 0002/0006.
-- Nothing is sent: the one-time token is returned to the owner or admin, once,
-- and only its hash is stored. Invitations made here always carry `staff`.
--
-- Also: accept_invitation() reactivates an existing membership, so a link that
-- was still pending could undo a later suspension. Ending a membership now
-- revokes that person's pending invitations.
--
-- Also: salon.customer_history showed every stylist's visits to any staff member
-- of an employee salon. Only people who may manage any appointment see all now.
--
-- rollback: drop public.salon_invite_staff, salon_staff_invitations,
--   salon_revoke_invitation, salon_accept_invitation and salon.invite_staff,
--   staff_invitations, revoke_invitation, accept_staff_invitation; drop trigger
--   memberships_revoke_invitations and identity.revoke_invitations_on_end();
--   restore salon.customer_history from 0078.
-- ===========================================================================

create or replace function salon._assert_can_invite(p_tenant uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon._gate(p_tenant, 'salon.stylists', 'salon.settings.manage');
  if not identity.has_permission(p_tenant, 'identity.invitation.create')
     or not identity.can_grant_role(p_tenant, 'staff') then
    raise exception 'insufficient privilege to invite staff' using errcode = 'insufficient_privilege';
  end if;
end; $$;
revoke all on function salon._assert_can_invite(uuid) from public, anon, authenticated;

-- returns the only copy of the token; asking again replaces the earlier link
create or replace function salon.invite_staff(p_tenant uuid, p_email text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_status text;
  v_selector text := encode(extensions.gen_random_bytes(12), 'hex');
  v_verifier text := encode(extensions.gen_random_bytes(32), 'hex');
  v_expires timestamptz := now() + interval '7 days';
begin
  perform salon._assert_can_invite(p_tenant);
  perform salon._lock(p_tenant);
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'enter a valid email address' using errcode = 'invalid_parameter_value';
  end if;
  select m.status::text into v_status
    from identity.memberships m join auth.users u on u.id = m.user_id
   where m.tenant_id = p_tenant and lower(u.email) = v_email;
  if v_status = 'active' then
    raise exception 'that person is already a member of this salon' using errcode = 'unique_violation';
  elsif v_status = 'suspended' then
    raise exception 'that person is suspended; an invitation cannot lift a suspension'
      using errcode = 'object_not_in_prerequisite_state';
  end if;
  update identity.invitations i set status = 'revoked'
   where i.tenant_id = p_tenant and lower(i.email::text) = v_email and i.status = 'pending';
  insert into identity.invitations
    (tenant_id, email, role_key, token_selector, token_verifier_hash, expires_at, invited_by)
  values (p_tenant, v_email, 'staff', v_selector,
    encode(extensions.digest(v_verifier, 'sha256'), 'hex'), v_expires, auth.uid());
  return jsonb_build_object('email', v_email, 'token', v_selector || '.' || v_verifier, 'expiresAt', v_expires);
end; $$;

create or replace function salon.staff_invitations(p_tenant uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform salon._assert_can_invite(p_tenant);
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', i.id, 'email', i.email, 'expiresAt', i.expires_at,
        'expired', i.expires_at <= now()) order by i.created_at, i.id)
      from identity.invitations i
     where i.tenant_id = p_tenant and i.status = 'pending' and i.role_key::text = 'staff'), '[]'::jsonb);
end; $$;

-- false when there was no such pending staff invitation in this salon
create or replace function salon.revoke_invitation(p_tenant uuid, p_invitation uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform salon._assert_can_invite(p_tenant);
  update identity.invitations i set status = 'revoked'
   where i.id = p_invitation and i.tenant_id = p_tenant and i.status = 'pending' and i.role_key::text = 'staff';
  return found;
end; $$;

-- the platform function checks token, address, expiry and single use; this adds
-- that the address has been proven to belong to the person accepting
create or replace function salon.accept_staff_invitation(p_token text) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (
      select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null) then
    raise exception 'confirm your email address first' using errcode = 'insufficient_privilege';
  end if;
  perform identity.accept_invitation(p_token);
end; $$;

create or replace function identity.revoke_invitations_on_end() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_row identity.memberships%rowtype := old;
begin
  update identity.invitations i set status = 'revoked'
    from auth.users u
   where u.id = v_row.user_id and i.tenant_id = v_row.tenant_id
     and lower(i.email::text) = lower(u.email) and i.status = 'pending';
  return null;
end; $$;
revoke all on function identity.revoke_invitations_on_end() from public, anon, authenticated;

drop trigger if exists memberships_revoke_invitations on identity.memberships;
create trigger memberships_revoke_invitations
  after update of status on identity.memberships
  for each row when (old.status = 'active' and new.status <> 'active')
  execute function identity.revoke_invitations_on_end();
drop trigger if exists memberships_revoke_invitations_delete on identity.memberships;
create trigger memberships_revoke_invitations_delete
  after delete on identity.memberships
  for each row execute function identity.revoke_invitations_on_end();

-- Without salon.appointment.manage a person sees a customer only if they have
-- served them, and only those visits. Anyone else looks like no such customer.
create or replace function salon.customer_history(p_tenant uuid, p_customer uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_all boolean;
begin
  perform salon._gate(p_tenant, 'salon.crm', 'salon.customer.read');
  v_all := identity.has_permission(p_tenant, 'salon.appointment.manage');
  if not exists (select 1 from salon.customers c where c.id = p_customer and c.tenant_id = p_tenant)
     or not (v_all or exists (
       select 1 from salon.appointments a join salon.stylists st on st.id = a.stylist_id
        where a.customer_id = p_customer and a.tenant_id = p_tenant and st.user_id = auth.uid())) then
    raise exception 'customer not found in this tenant' using errcode = 'no_data_found';
  end if;
  return jsonb_build_object(
    'customer', (select jsonb_build_object('id', c.id, 'name', c.full_name, 'email', c.email, 'phone', c.phone, 'notes', c.notes) from salon.customers c where c.id = p_customer),
    'visits', coalesce((select jsonb_agg(jsonb_build_object('appointment', a.id, 'starts_at', a.starts_at, 'status', a.status, 'service', sv.name, 'stylist', st.display_name, 'price_cents', a.price_cents) order by a.starts_at desc)
      from salon.appointments a join salon.services sv on sv.id = a.service_id join salon.stylists st on st.id = a.stylist_id
      where a.customer_id = p_customer and a.tenant_id = p_tenant and (v_all or st.user_id = auth.uid())), '[]'::jsonb));
end; $$;

create or replace function public.salon_invite_staff(p_tenant uuid, p_email text) returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select salon.invite_staff(p_tenant, p_email) $$;
create or replace function public.salon_staff_invitations(p_tenant uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select salon.staff_invitations(p_tenant) $$;
create or replace function public.salon_revoke_invitation(p_tenant uuid, p_invitation uuid) returns boolean
language sql volatile security invoker set search_path = '' as $$
  select salon.revoke_invitation(p_tenant, p_invitation) $$;
create or replace function public.salon_accept_invitation(p_token text) returns void
language sql volatile security invoker set search_path = '' as $$
  select salon.accept_staff_invitation(p_token) $$;

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'public' and p.proname in ('salon_invite_staff','salon_staff_invitations','salon_revoke_invitation','salon_accept_invitation'))
       or (n.nspname = 'salon' and p.proname in ('invite_staff','staff_invitations','revoke_invitation','accept_staff_invitation','customer_history')) loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
