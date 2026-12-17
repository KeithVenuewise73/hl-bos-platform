-- HL-BOS 0068: database persistence for the Agency OS engine.
--
-- The engine works over a whole-state document (AgencyState). This stores that document per tenant, with:
--   * optimistic concurrency: a save names the version it was based on, and loses cleanly if someone else saved first
--   * tenant isolation: forced row level security; reads need agency.company.read
--   * writes only through security-definer functions that need agency.company.manage
--   * a rolling history of the last 10 saved versions, so a bad save can be rolled back
--   * a compact audit record per save (counts and size, never the prospect data itself)
--
-- Deliberately NO row-level audit trigger on these tables: audit.emit would copy the whole document, including
-- prospect contact details, into the audit log on every save.
--
-- This is the persistence seam only. The relational agency tables (0062-0067) remain the target for reporting and
-- the compliance-grade pipeline; a later migration can project this document into them.
--
-- rollback: drop function if exists agency.restore_state(uuid, bigint);
--           drop function if exists agency.save_state(uuid, bigint, jsonb);
--           drop function if exists agency.load_state(uuid);
--           drop table if exists agency.engine_state_history, agency.engine_state;

create table if not exists agency.engine_state (
  tenant_id  uuid primary key references platform.tenants(id) on delete cascade,
  version    bigint not null check (version >= 1),
  state      jsonb not null check (jsonb_typeof(state) = 'object'),
  saved_by   uuid,
  saved_at   timestamptz not null default now()
);

create table if not exists agency.engine_state_history (
  tenant_id uuid not null references platform.tenants(id) on delete cascade,
  version   bigint not null,
  state     jsonb not null,
  saved_by  uuid,
  saved_at  timestamptz not null,
  primary key (tenant_id, version)
);

do $$
declare t text;
begin
  foreach t in array array['engine_state','engine_state_history']
  loop
    execute format('alter table agency.%I enable row level security', t);
    execute format('alter table agency.%I force row level security', t);
    execute format('drop policy if exists %I on agency.%I', t || '_select', t);
    execute format($p$create policy %I on agency.%I for select to authenticated
      using (identity.has_permission(tenant_id, 'agency.company.read') or identity.is_platform_admin())$p$,
      t || '_select', t);
    execute format('grant select on agency.%I to authenticated', t);
  end loop;
end $$;

-- Returns {"version": n, "state": {...}}; version 0 and a null state when nothing has been saved yet.
create or replace function agency.load_state(p_tenant uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r agency.engine_state;
begin
  if not identity.has_permission(p_tenant, 'agency.company.read') then
    raise exception 'insufficient privilege to read agency data' using errcode = 'insufficient_privilege';
  end if;
  select * into r from agency.engine_state where tenant_id = p_tenant;
  if not found then
    return jsonb_build_object('version', 0, 'state', null);
  end if;
  return jsonb_build_object('version', r.version, 'state', r.state);
end; $$;

-- Saves the document. p_expected_version is the version the caller loaded (0 for the first save). If another save
-- landed in between, this raises 40001 and changes nothing. Returns the new version.
create or replace function agency.save_state(p_tenant uuid, p_expected_version bigint, p_state jsonb)
returns bigint language plpgsql volatile security definer set search_path = '' as $$
declare cur agency.engine_state; v bigint;
begin
  if not identity.has_permission(p_tenant, 'agency.company.manage') then
    raise exception 'insufficient privilege to save agency data' using errcode = 'insufficient_privilege';
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'state must be a JSON object' using errcode = 'check_violation';
  end if;
  if octet_length(p_state::text) > 25000000 then
    raise exception 'state is larger than 25 MB' using errcode = 'check_violation';
  end if;
  if p_expected_version is null or p_expected_version < 0 then
    raise exception 'expected version is required' using errcode = 'check_violation';
  end if;

  select * into cur from agency.engine_state where tenant_id = p_tenant for update;
  if not found then
    if p_expected_version <> 0 then
      raise exception 'saved version has changed; reload and retry' using errcode = 'serialization_failure';
    end if;
    v := 1;
    insert into agency.engine_state (tenant_id, version, state, saved_by) values (p_tenant, v, p_state, auth.uid());
  else
    if cur.version <> p_expected_version then
      raise exception 'saved version has changed; reload and retry' using errcode = 'serialization_failure';
    end if;
    insert into agency.engine_state_history (tenant_id, version, state, saved_by, saved_at)
      values (cur.tenant_id, cur.version, cur.state, cur.saved_by, cur.saved_at);
    v := cur.version + 1;
    update agency.engine_state set version = v, state = p_state, saved_by = auth.uid(), saved_at = now()
     where tenant_id = p_tenant;
    delete from agency.engine_state_history where tenant_id = p_tenant and version <= v - 11;
  end if;

  perform audit.log_security_event('agency.state.save', 'allowed', 'info', p_tenant, 'engine_state', v::text,
    jsonb_build_object('bytes', octet_length(p_state::text),
      'companies', coalesce(jsonb_array_length(p_state->'companies'), 0),
      'opportunities', coalesce(jsonb_array_length(p_state->'opportunities'), 0)));
  return v;
end; $$;

-- Puts an earlier saved version back as a NEW version (history is never rewritten). Needs the manage permission.
create or replace function agency.restore_state(p_tenant uuid, p_version bigint)
returns bigint language plpgsql volatile security definer set search_path = '' as $$
declare h agency.engine_state_history; cur bigint;
begin
  if not identity.has_permission(p_tenant, 'agency.company.manage') then
    raise exception 'insufficient privilege to restore agency data' using errcode = 'insufficient_privilege';
  end if;
  select * into h from agency.engine_state_history where tenant_id = p_tenant and version = p_version;
  if not found then
    raise exception 'version % is not in the history', p_version using errcode = 'no_data_found';
  end if;
  select version into cur from agency.engine_state where tenant_id = p_tenant;
  return agency.save_state(p_tenant, cur, h.state);
end; $$;

do $$
declare f text;
begin
  foreach f in array array[
    'agency.load_state(uuid)',
    'agency.save_state(uuid,bigint,jsonb)',
    'agency.restore_state(uuid,bigint)']
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
