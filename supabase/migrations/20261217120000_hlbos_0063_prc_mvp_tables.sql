-- ===========================================================================
-- 0063_prc_mvp_tables — PRC MVP: accounts, invitations, profiles, consulting,
-- communications, platform directory, notifications.
--
-- NOT APPLIED ANYWHERE. Verified on a local PostgreSQL only.
--
-- Accounts are the app's own (scrypt password hashes, hashed session tokens,
-- hashed one-time invitation/reset tokens) so PRC runs on any PostgreSQL and can be
-- extracted from this repository. The app sets `request.jwt.claim.sub` and switches to
-- the `authenticated` role per request, so the SAME row-level-security policies as
-- 0062 govern every user query. Moving to Supabase Auth later changes how that claim
-- is set, not the policies.
--
-- app_users / sessions / invitations have RLS and NO policies: service connection only.
-- rollback: drop the tables below, then `alter table prc.workspaces drop column profile_kind;`
--           `alter table prc.opportunities drop column notes;`
-- ===========================================================================
alter table prc.workspaces add column profile_kind text not null default 'generic' check (profile_kind in ('keith','michelle','generic'));
alter table prc.opportunities add column notes text;
grant update (verification_status, notes) on prc.opportunities to authenticated;

create table prc.app_users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  display_name text not null check (length(display_name) between 1 and 120),
  password_hash text,
  email_confirmed_at timestamptz,
  disabled_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index app_users_email_key on prc.app_users (lower(email));

create table prc.sessions (
  token_hash text primary key,
  user_id uuid not null references prc.app_users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index on prc.sessions (user_id);

create table prc.invitations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('invite','reset')),
  email text not null,
  display_name text,
  workspace_id uuid references prc.workspaces(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','admin','member')),
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table prc.profiles (
  workspace_id uuid primary key references prc.workspaces(id) on delete cascade,
  headline text, summary text,
  preferences jsonb not null default '{}',
  revenue_target_cents bigint check (revenue_target_cents >= 0),
  updated_at timestamptz not null default now()
);

create table prc.consulting_engagements (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references prc.workspaces(id) on delete cascade,
  opportunity_id uuid references prc.opportunities(id) on delete set null,
  network text not null,
  recruiter text,
  topic text not null,
  client_description text,
  stage text not null default 'opportunity_discovered',
  proposed_rate_cents bigint check (proposed_rate_cents >= 0),
  accepted_rate_cents bigint check (accepted_rate_cents >= 0),
  est_minutes_min int, est_minutes_max int,
  actual_billable_minutes int check (actual_billable_minutes >= 0),
  compliance_notes text,
  notes text,
  user_reported_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on prc.consulting_engagements (workspace_id, stage);
create table prc.consulting_stage_history (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references prc.workspaces(id) on delete cascade,
  engagement_id uuid not null references prc.consulting_engagements(id) on delete cascade,
  from_stage text, to_stage text not null, note text,
  changed_by uuid, created_at timestamptz not null default now()
);

create table prc.communications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references prc.workspaces(id) on delete cascade,
  opportunity_id uuid references prc.opportunities(id) on delete cascade,
  engagement_id uuid references prc.consulting_engagements(id) on delete cascade,
  direction text not null check (direction in ('inbound','outbound','note')),
  channel text not null default 'other',
  contact text,
  summary text not null check (length(summary) between 1 and 4000),
  occurred_at timestamptz not null default now(),
  created_by uuid, created_at timestamptz not null default now(),
  check (opportunity_id is not null or engagement_id is not null)
);
create index on prc.communications (workspace_id, occurred_at desc);

create table prc.platforms (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references prc.workspaces(id) on delete cascade,
  name text not null, website text, category text not null,
  registration_status text not null default 'not_registered' check (registration_status in ('not_registered','registered','profile_complete','assessment_pending','active','rejected')),
  legitimacy text not null default 'unverified' check (legitimacy in ('unverified','verified','suspect')),
  notes text, last_reviewed_on date,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (workspace_id, name)
);

create table prc.notification_preferences (
  workspace_id uuid not null references prc.workspaces(id) on delete cascade,
  user_id uuid not null,
  category text not null,
  in_app boolean not null default true,
  email boolean not null default false,
  primary key (workspace_id, user_id, category)
);
create table prc.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references prc.workspaces(id) on delete cascade,
  user_id uuid not null,
  category text not null, title text not null, link text,
  dedupe_key text not null,
  read_at timestamptz, created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);

create trigger t_touch before update on prc.profiles for each row execute function prc.touch();
create trigger t_touch before update on prc.consulting_engagements for each row execute function prc.touch();
create trigger t_touch before update on prc.platforms for each row execute function prc.touch();
create trigger t_lock before update on prc.consulting_engagements for each row execute function prc.lock_ownership();

create or replace function prc.log_consulting_stage() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.stage is distinct from old.stage then
    insert into prc.consulting_stage_history (workspace_id, engagement_id, from_stage, to_stage, changed_by)
    values (new.workspace_id, new.id, old.stage, new.stage, auth.uid());
  end if;
  return new;
end $$;
create trigger t_stage after update on prc.consulting_engagements for each row execute function prc.log_consulting_stage();

alter table prc.app_users enable row level security;
alter table prc.sessions enable row level security;
alter table prc.invitations enable row level security;
alter table prc.profiles enable row level security;
alter table prc.consulting_engagements enable row level security;
alter table prc.consulting_stage_history enable row level security;
alter table prc.communications enable row level security;
alter table prc.platforms enable row level security;
alter table prc.notification_preferences enable row level security;
alter table prc.notifications enable row level security;
revoke all on prc.app_users, prc.sessions, prc.invitations, prc.profiles, prc.consulting_engagements, prc.consulting_stage_history,
  prc.communications, prc.platforms, prc.notification_preferences, prc.notifications from public, anon, authenticated;

-- member-owned tables: read/insert/update by workspace members
do $$ declare t text; begin
  foreach t in array array['profiles','consulting_engagements','communications','platforms'] loop
    execute format('create policy %I_read on prc.%I for select to authenticated using (prc.is_member(workspace_id))', t, t);
    execute format('create policy %I_ins on prc.%I for insert to authenticated with check (prc.is_member(workspace_id))', t, t);
  end loop;
  foreach t in array array['profiles','consulting_engagements','platforms'] loop
    execute format('create policy %I_upd on prc.%I for update to authenticated using (prc.is_member(workspace_id)) with check (prc.is_member(workspace_id))', t, t);
  end loop;
end $$;
grant select, insert on prc.profiles, prc.consulting_engagements, prc.communications, prc.platforms to authenticated;
grant update (headline, summary, preferences, revenue_target_cents) on prc.profiles to authenticated;
grant update (recruiter, topic, client_description, stage, proposed_rate_cents, accepted_rate_cents, est_minutes_min, est_minutes_max, actual_billable_minutes, compliance_notes, notes, user_reported_on) on prc.consulting_engagements to authenticated;
grant update (website, category, registration_status, legitimacy, notes, last_reviewed_on) on prc.platforms to authenticated;

create policy csh_read on prc.consulting_stage_history for select to authenticated using (prc.is_member(workspace_id));
grant select on prc.consulting_stage_history to authenticated;

-- personal tables: your own rows only, and only in a workspace you belong to
create policy np_own on prc.notification_preferences for all to authenticated
  using (user_id = auth.uid() and prc.is_member(workspace_id)) with check (user_id = auth.uid() and prc.is_member(workspace_id));
grant select, insert, update on prc.notification_preferences to authenticated;
create policy n_read on prc.notifications for select to authenticated using (user_id = auth.uid() and prc.is_member(workspace_id));
create policy n_upd on prc.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select on prc.notifications to authenticated;
grant update (read_at) on prc.notifications to authenticated;
