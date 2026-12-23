-- HL-BOS 0070: database persistence for the Venture Studio product lifecycle.
--
-- The lifecycle engine works over a whole-state document (LifecycleState). This stores that document per tenant,
-- following 0068 (Agency engine state):
--   * optimistic concurrency: a save names the version it was based on, and loses cleanly if someone else saved first
--   * forced row level security; reads need the platform permission vstudio.opportunity.read
--   * writes only through security-definer functions that need vstudio.opportunity.manage
--   * a rolling history of the last 10 saved versions, so a bad save can be rolled back
--   * a compact audit record per save (counts and size, never the document itself)
--
-- The CEO's decisions live in the document's "decisions" array, and they are what authorises a Factory build.
-- So the save function itself enforces:
--   * changing "decisions" needs vstudio.decision.create, the permission vstudio.record_decision uses
--   * recorded decisions are never altered, removed or reordered, not even by the CEO; new ones are added at the end
--   * every new decision has its own id, so it cannot shadow an earlier one
-- A restore therefore brings back everything EXCEPT decisions, which stay as they are now.
--
-- Permissions are the Venture Studio's platform permissions (as in 0029): the document is keyed by tenant, and only
-- platform staff can reach it. Tenant members have no access to it, their own tenant's included.
--
-- Deliberately NO row-level audit trigger on these tables: audit.emit would copy the whole document into the audit
-- log on every save.
--
-- rollback: drop function if exists vstudio.restore_lifecycle_state(uuid, bigint);
--           drop function if exists vstudio.save_lifecycle_state(uuid, bigint, jsonb);
--           drop function if exists vstudio.load_lifecycle_state(uuid);
--           drop table if exists vstudio.lifecycle_state_history, vstudio.lifecycle_state;
--           (dropping the tables deletes the saved lifecycle records, decisions included; export them first)

create table if not exists vstudio.lifecycle_state (
  tenant_id  uuid primary key references platform.tenants(id) on delete cascade,
  version    bigint not null check (version >= 1),
  state      jsonb not null check (jsonb_typeof(state) = 'object'),
  saved_by   uuid,
  saved_at   timestamptz not null default now()
);

create table if not exists vstudio.lifecycle_state_history (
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
  foreach t in array array['lifecycle_state','lifecycle_state_history']
  loop
    execute format('alter table vstudio.%I enable row level security', t);
    execute format('alter table vstudio.%I force row level security', t);
    execute format('revoke all on vstudio.%I from public, anon, authenticated', t);
    execute format('drop policy if exists %I on vstudio.%I', t || '_select', t);
    execute format($p$create policy %I on vstudio.%I for select to authenticated
      using (identity.has_platform_permission('vstudio.opportunity.read'))$p$, t || '_select', t);
    execute format('grant select on vstudio.%I to authenticated', t);
  end loop;
end $$;

-- Returns {"version": n, "state": {...}}; version 0 and a null state when nothing has been saved yet.
create or replace function vstudio.load_lifecycle_state(p_tenant uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r vstudio.lifecycle_state;
begin
  perform vstudio._require('vstudio.opportunity.read');
  select * into r from vstudio.lifecycle_state where tenant_id = p_tenant;
  if not found then
    return jsonb_build_object('version', 0, 'state', null);
  end if;
  return jsonb_build_object('version', r.version, 'state', r.state);
end; $$;

-- Saves the document. p_expected_version is the version the caller loaded (0 for the first save). If another save
-- landed in between, this raises 40001 and changes nothing. Returns the new version.
create or replace function vstudio.save_lifecycle_state(p_tenant uuid, p_expected_version bigint, p_state jsonb)
returns bigint language plpgsql volatile security definer set search_path = '' as $$
declare
  cur vstudio.lifecycle_state;
  v bigint;
  k text;
  old_decisions jsonb;
  new_decisions jsonb;
  old_count int;
begin
  perform vstudio._require('vstudio.opportunity.manage');
  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'state must be a JSON object' using errcode = 'check_violation';
  end if;
  if octet_length(p_state::text) > 25000000 then
    raise exception 'state is larger than 25 MB' using errcode = 'check_violation';
  end if;
  foreach k in array array['products','prospectuses','decisions','jobs','releases','log']
  loop
    if p_state ? k and jsonb_typeof(p_state->k) <> 'array' then
      raise exception '"%" must be a JSON array', k using errcode = 'check_violation';
    end if;
  end loop;
  if p_expected_version is null or p_expected_version < 0 then
    raise exception 'expected version is required' using errcode = 'check_violation';
  end if;

  -- The row lock makes a second saver wait here and then see the new version.
  select * into cur from vstudio.lifecycle_state where tenant_id = p_tenant for update;
  if coalesce(cur.version, 0) <> p_expected_version then
    raise exception 'saved version has changed; reload and retry' using errcode = 'serialization_failure';
  end if;

  -- The CEO's decisions. A missing array counts as empty, so leaving it out cannot remove anything.
  old_decisions := coalesce(cur.state->'decisions', '[]'::jsonb);
  new_decisions := coalesce(p_state->'decisions', '[]'::jsonb);
  if new_decisions <> old_decisions then
    perform vstudio._require('vstudio.decision.create');
    old_count := jsonb_array_length(old_decisions);
    if (select coalesce(jsonb_agg(d.value order by d.n), '[]'::jsonb)
          from jsonb_array_elements(new_decisions) with ordinality as d(value, n)
         where d.n <= old_count) <> old_decisions then
      raise exception 'recorded decisions cannot be altered or removed' using errcode = 'check_violation';
    end if;
    if exists (
      select 1 from jsonb_array_elements(new_decisions) with ordinality as d(value, n)
       where d.n > old_count
         and (coalesce(d.value->>'id', '') = ''
              or (select count(*) from jsonb_array_elements(new_decisions) as o(value)
                   where o.value->>'id' = d.value->>'id') > 1)) then
      raise exception 'each new decision needs its own id' using errcode = 'check_violation';
    end if;
  end if;

  if cur.version is null then
    v := 1;
    insert into vstudio.lifecycle_state (tenant_id, version, state, saved_by)
      values (p_tenant, v, p_state, auth.uid())
      on conflict (tenant_id) do nothing;
    -- Two first saves at once: there was no row to lock, so the loser lands here.
    if not found then
      raise exception 'saved version has changed; reload and retry' using errcode = 'serialization_failure';
    end if;
  else
    insert into vstudio.lifecycle_state_history (tenant_id, version, state, saved_by, saved_at)
      values (cur.tenant_id, cur.version, cur.state, cur.saved_by, cur.saved_at);
    v := cur.version + 1;
    update vstudio.lifecycle_state set version = v, state = p_state, saved_by = auth.uid(), saved_at = now()
     where tenant_id = p_tenant;
    delete from vstudio.lifecycle_state_history where tenant_id = p_tenant and version <= v - 11;
  end if;

  perform audit.log_security_event('vstudio.lifecycle.save', 'allowed', 'info', p_tenant, 'lifecycle_state', v::text,
    jsonb_build_object('bytes', octet_length(p_state::text),
      'products', coalesce(jsonb_array_length(p_state->'products'), 0),
      'prospectuses', coalesce(jsonb_array_length(p_state->'prospectuses'), 0),
      'decisions', jsonb_array_length(new_decisions),
      'decisions_added', jsonb_array_length(new_decisions) - jsonb_array_length(old_decisions),
      'jobs', coalesce(jsonb_array_length(p_state->'jobs'), 0),
      'releases', coalesce(jsonb_array_length(p_state->'releases'), 0)));
  return v;
end; $$;

-- Puts an earlier saved version back as a NEW version (history is never rewritten). Decisions recorded since are kept:
-- the restored document carries today's decisions. Needs the manage permission.
create or replace function vstudio.restore_lifecycle_state(p_tenant uuid, p_version bigint)
returns bigint language plpgsql volatile security definer set search_path = '' as $$
declare h vstudio.lifecycle_state_history; cur vstudio.lifecycle_state;
begin
  perform vstudio._require('vstudio.opportunity.manage');
  select * into h from vstudio.lifecycle_state_history where tenant_id = p_tenant and version = p_version;
  if not found then
    raise exception 'version % is not in the history', p_version using errcode = 'no_data_found';
  end if;
  select * into cur from vstudio.lifecycle_state where tenant_id = p_tenant for update;
  return vstudio.save_lifecycle_state(p_tenant, cur.version,
    jsonb_set(h.state, '{decisions}', coalesce(cur.state->'decisions', '[]'::jsonb)));
end; $$;

do $$
declare f text;
begin
  foreach f in array array[
    'vstudio.load_lifecycle_state(uuid)',
    'vstudio.save_lifecycle_state(uuid,bigint,jsonb)',
    'vstudio.restore_lifecycle_state(uuid,bigint)']
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
