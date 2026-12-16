-- ===========================================================================
-- 0062_professional_revenue_center — Professional Revenue Center (PRC), MVP schema
--
-- NOT APPLIED ANYWHERE. Written and verified against a local PostgreSQL only.
-- Applying it needs CEO approval and a decision on which Supabase project holds it
-- (a dedicated project is recommended; see docs/products/professional-revenue-center).
--
-- Rules enforced HERE, in the database, not in the page:
--   1. Every row belongs to a workspace; you see it only if you are a member.
--   2. A member cannot move a row to another workspace, or edit ownership fields.
--   3. Only owners/admins change membership; nobody can promote themselves.
--   4. Potential revenue and received revenue are distinct statuses (never summed).
--   5. Discovery credentials are stored hashed, scoped to ONE workspace, expire, and
--      are unreadable by any signed-in user (service role only).
--   6. Default deny: RLS on, and only the policies below exist.
--
-- rollback: drop schema prc cascade;
-- ===========================================================================
create schema if not exists prc;
revoke all on schema prc from public;
grant usage on schema prc to authenticated;

create or replace function prc.touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create table prc.workspaces (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(name) between 1 and 120),
  slug        text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table prc.workspace_members (
  workspace_id uuid not null references prc.workspaces(id) on delete cascade,
  user_id      uuid not null,
  role         text not null check (role in ('owner','admin','member')),
  created_at   timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index on prc.workspace_members (user_id);

-- Membership test. SECURITY DEFINER so policies on workspace_members cannot recurse.
create or replace function prc.is_member(ws uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from prc.workspace_members m where m.workspace_id = ws and m.user_id = auth.uid());
$$;
create or replace function prc.is_admin(ws uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from prc.workspace_members m where m.workspace_id = ws and m.user_id = auth.uid() and m.role in ('owner','admin'));
$$;
revoke all on function prc.is_member(uuid), prc.is_admin(uuid) from public;
grant execute on function prc.is_member(uuid), prc.is_admin(uuid) to authenticated;

create table prc.discovery_batches (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references prc.workspaces(id) on delete cascade,
  source       text not null,
  label        text,
  idempotency_key text,
  request_hash text,
  accepted     int not null default 0,
  duplicates   int not null default 0,
  rejected     int not null default 0,
  errors       jsonb not null default '[]',
  created_at   timestamptz not null default now(),
  unique (workspace_id, idempotency_key)
);

create table prc.opportunities (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references prc.workspaces(id) on delete cascade,
  batch_id      uuid references prc.discovery_batches(id) on delete set null,
  external_source_id text not null,
  fingerprint   text not null,
  employer      text not null,
  title         text not null,
  category      text not null,
  description   text,
  source_url    text,
  application_url text,
  location      text,
  work_mode     text not null default 'unknown' check (work_mode in ('remote','hybrid','onsite','unknown')),
  employment_type text not null default 'unknown',
  posted_at     timestamptz,
  deadline      timestamptz,
  comp_min      numeric check (comp_min >= 0),
  comp_max      numeric check (comp_max >= 0),
  comp_unit     text not null default 'unknown' check (comp_unit in ('hourly','annual','monthly','weekly','per_project','per_consultation','per_placement','commission','unknown')),
  verification_status text not null default 'unverified' check (verification_status in ('unverified','verified','expired','fraudulent')),
  fit_score     numeric check (fit_score between 0 and 100),
  score_detail  jsonb,
  priority      text,
  next_action   text,
  record        jsonb not null default '{}',
  status        text not null default 'discovered',
  dismissed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (comp_min is null or comp_max is null or comp_min <= comp_max),
  unique (workspace_id, external_source_id),
  unique (workspace_id, fingerprint)
);
create index on prc.opportunities (workspace_id, status);

create table prc.opportunity_status_history (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references prc.workspaces(id) on delete cascade,
  opportunity_id uuid not null references prc.opportunities(id) on delete cascade,
  from_status text, to_status text not null, note text,
  changed_by uuid, created_at timestamptz not null default now()
);
create index on prc.opportunity_status_history (opportunity_id);

create table prc.revenue_records (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references prc.workspaces(id) on delete cascade,
  opportunity_id uuid references prc.opportunities(id) on delete set null,
  stream text not null, platform text, client text,
  status text not null check (status in ('projected','contracted','earned','invoiced','received')),
  amount_cents bigint not null check (amount_cents >= 0),
  hours numeric check (hours >= 0),
  occurred_on date not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on prc.revenue_records (workspace_id, status);

-- Hashed, workspace-scoped, expiring, revocable. Never readable by a signed-in user.
create table prc.discovery_credentials (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references prc.workspaces(id) on delete cascade,
  label text not null,
  token_hash text not null unique,
  scopes text[] not null default '{discovery:import}' check (scopes <@ array['discovery:import','discovery:read_batches']),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create table prc.audit_logs (
  id bigint generated always as identity primary key,
  workspace_id uuid,
  actor text not null,
  action text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- updated_at triggers
create trigger t_touch before update on prc.workspaces for each row execute function prc.touch();
create trigger t_touch before update on prc.opportunities for each row execute function prc.touch();
create trigger t_touch before update on prc.revenue_records for each row execute function prc.touch();

-- Ownership is immutable: a member cannot re-home a row or change who made it.
create or replace function prc.lock_ownership() returns trigger language plpgsql as $$
begin
  if new.workspace_id is distinct from old.workspace_id then
    raise exception 'workspace_id cannot be changed' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger t_lock before update on prc.opportunities for each row execute function prc.lock_ownership();
create trigger t_lock before update on prc.revenue_records for each row execute function prc.lock_ownership();

-- Audit logs are append-only even for the service role.
create or replace function prc.deny_mutation() returns trigger language plpgsql as $$
begin raise exception 'audit_logs is append-only' using errcode = '42501'; end $$;
create trigger t_deny before update or delete on prc.audit_logs for each row execute function prc.deny_mutation();

-- Every status change is recorded.
create or replace function prc.log_status() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    insert into prc.opportunity_status_history (workspace_id, opportunity_id, from_status, to_status, changed_by)
    values (new.workspace_id, new.id, old.status, new.status, auth.uid());
  end if;
  return new;
end $$;
create trigger t_status after update on prc.opportunities for each row execute function prc.log_status();

-- ---------------------------------------------------------------- RLS
alter table prc.workspaces enable row level security;
alter table prc.workspace_members enable row level security;
alter table prc.discovery_batches enable row level security;
alter table prc.opportunities enable row level security;
alter table prc.opportunity_status_history enable row level security;
alter table prc.revenue_records enable row level security;
alter table prc.discovery_credentials enable row level security;  -- no policy: service role only
alter table prc.audit_logs enable row level security;             -- no policy: service role only

revoke all on all tables in schema prc from public, anon, authenticated;

create policy ws_read on prc.workspaces for select to authenticated using (prc.is_member(id));
grant select on prc.workspaces to authenticated;

create policy mem_read on prc.workspace_members for select to authenticated using (user_id = auth.uid() or prc.is_admin(workspace_id));
grant select on prc.workspace_members to authenticated;  -- membership changes: service role / provisioning only

create policy batch_read on prc.discovery_batches for select to authenticated using (prc.is_member(workspace_id));
grant select on prc.discovery_batches to authenticated;

create policy opp_read on prc.opportunities for select to authenticated using (prc.is_member(workspace_id));
create policy opp_ins  on prc.opportunities for insert to authenticated with check (prc.is_member(workspace_id));
create policy opp_upd  on prc.opportunities for update to authenticated using (prc.is_member(workspace_id)) with check (prc.is_member(workspace_id));
grant select, insert on prc.opportunities to authenticated;
grant update (status, priority, next_action, dismissed_at, fit_score, score_detail) on prc.opportunities to authenticated;

create policy hist_read on prc.opportunity_status_history for select to authenticated using (prc.is_member(workspace_id));
grant select on prc.opportunity_status_history to authenticated;

create policy rev_read on prc.revenue_records for select to authenticated using (prc.is_member(workspace_id));
create policy rev_ins  on prc.revenue_records for insert to authenticated with check (prc.is_member(workspace_id));
create policy rev_upd  on prc.revenue_records for update to authenticated using (prc.is_member(workspace_id)) with check (prc.is_member(workspace_id));
create policy rev_del  on prc.revenue_records for delete to authenticated using (prc.is_member(workspace_id));
grant select, insert, delete on prc.revenue_records to authenticated;
grant update (stream, platform, client, status, amount_cents, hours, occurred_on, note) on prc.revenue_records to authenticated;
