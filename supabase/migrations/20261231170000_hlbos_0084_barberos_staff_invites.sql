-- ===========================================================================
-- hlbos_0084_barberos_staff_invites -- a barbershop owner or admin can invite
-- staff with a hand-delivered, one-time link.
-- NOT APPLIED anywhere by this repository change.
--
-- The same identity.invitations rows as 0083. Accepting is unchanged
-- (public.salon_accept_invitation checks nothing salon-specific), and the 0083
-- trigger already revokes pending links when a membership ends. Nothing is
-- sent, and invitations made here always carry `staff`.
--
-- rollback: drop public.barberos_invite_staff, barberos_staff_invitations,
--   barberos_revoke_invitation and barberos.invite_staff, staff_invitations,
--   revoke_invitation, _assert_can_invite.
-- ===========================================================================

create or replace function barberos._assert_can_invite(p_tenant uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not identity.has_permission(p_tenant, 'barberos.shop.manage')
     or not identity.has_permission(p_tenant, 'identity.invitation.create')
     or not identity.can_grant_role(p_tenant, 'staff')
     or not exists (select 1 from barberos.shops s where s.tenant_id = p_tenant) then
    raise exception 'insufficient privilege to invite staff' using errcode = 'insufficient_privilege';
  end if;
end; $$;
revoke all on function barberos._assert_can_invite(uuid) from public, anon, authenticated;

-- returns the only copy of the token; asking again replaces the earlier link
create or replace function barberos.invite_staff(p_tenant uuid, p_email text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_status text;
  v_selector text := encode(extensions.gen_random_bytes(12), 'hex');
  v_verifier text := encode(extensions.gen_random_bytes(32), 'hex');
  v_expires timestamptz := now() + interval '7 days';
begin
  perform barberos._assert_can_invite(p_tenant);
  perform pg_advisory_xact_lock(hashtextextended('barberos.invite:' || p_tenant::text, 0));
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'enter a valid email address' using errcode = 'invalid_parameter_value';
  end if;
  select m.status::text into v_status
    from identity.memberships m join auth.users u on u.id = m.user_id
   where m.tenant_id = p_tenant and lower(u.email) = v_email;
  if v_status = 'active' then
    raise exception 'that person is already a member of this shop' using errcode = 'unique_violation';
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

create or replace function barberos.staff_invitations(p_tenant uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform barberos._assert_can_invite(p_tenant);
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', i.id, 'email', i.email, 'expiresAt', i.expires_at,
        'expired', i.expires_at <= now()) order by i.created_at, i.id)
      from identity.invitations i
     where i.tenant_id = p_tenant and i.status = 'pending' and i.role_key::text = 'staff'), '[]'::jsonb);
end; $$;

-- false when there was no such pending staff invitation in this shop
create or replace function barberos.revoke_invitation(p_tenant uuid, p_invitation uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform barberos._assert_can_invite(p_tenant);
  update identity.invitations i set status = 'revoked'
   where i.id = p_invitation and i.tenant_id = p_tenant and i.status = 'pending' and i.role_key::text = 'staff';
  return found;
end; $$;

create or replace function public.barberos_invite_staff(p_tenant uuid, p_email text) returns jsonb
language sql volatile security invoker set search_path = '' as $$
  select barberos.invite_staff(p_tenant, p_email) $$;
create or replace function public.barberos_staff_invitations(p_tenant uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select barberos.staff_invitations(p_tenant) $$;
create or replace function public.barberos_revoke_invitation(p_tenant uuid, p_invitation uuid) returns boolean
language sql volatile security invoker set search_path = '' as $$
  select barberos.revoke_invitation(p_tenant, p_invitation) $$;

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'public' and p.proname in ('barberos_invite_staff','barberos_staff_invitations','barberos_revoke_invitation'))
       or (n.nspname = 'barberos' and p.proname in ('invite_staff','staff_invitations','revoke_invitation')) loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
