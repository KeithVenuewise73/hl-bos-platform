-- ===========================================================================
-- prc_0002_mvp_tables — PRC MVP: accounts, invitations, profiles, consulting,
-- communications, platform directory, notifications. Requires prc_0001_core.
--
-- NOT APPLIED ANYWHERE until the target project's pre-checks are signed off.
--
-- Accounts are the app's own (scrypt password hashes, hashed session tokens, hashed
-- one-time invitation/reset tokens), so PRC needs no Supabase Auth and no access to any
-- other schema. app_users / sessions / invitations have RLS and NO policies for prc_user:
-- only the table owner (prc_app, the server) reaches them.
--
-- rollback: drop schema prc cascade (see prc_0001_core).
-- ===========================================================================
set role prc_app;
alter table prc.workspaces add column profile_kind text not null default 'generic' check (profile_kind in ('keith','michelle','generic'));
alter table prc.opportunities add column notes text;
grant update (verification_status, notes) on prc.opportunities to prc_user;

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
    values (new.workspace_id, new.id, old.stage, new.stage, prc.current_user_id());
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
  prc.communications, prc.platforms, prc.notification_preferences, prc.notifications from public;

-- member-owned tables: read/insert/update by workspace members
do $$ declare t text; begin
  foreach t in array array['profiles','consulting_engagements','communications','platforms'] loop
    execute format('create policy %I_read on prc.%I for select to prc_user using (prc.is_member(workspace_id))', t, t);
    execute format('create policy %I_ins on prc.%I for insert to prc_user with check (prc.is_member(workspace_id))', t, t);
  end loop;
  foreach t in array array['profiles','consulting_engagements','platforms'] loop
    execute format('create policy %I_upd on prc.%I for update to prc_user using (prc.is_member(workspace_id)) with check (prc.is_member(workspace_id))', t, t);
  end loop;
end $$;
grant select, insert on prc.profiles, prc.consulting_engagements, prc.communications, prc.platforms to prc_user;
grant update (headline, summary, preferences, revenue_target_cents) on prc.profiles to prc_user;
grant update (recruiter, topic, client_description, stage, proposed_rate_cents, accepted_rate_cents, est_minutes_min, est_minutes_max, actual_billable_minutes, compliance_notes, notes, user_reported_on) on prc.consulting_engagements to prc_user;
grant update (website, category, registration_status, legitimacy, notes, last_reviewed_on) on prc.platforms to prc_user;

create policy csh_read on prc.consulting_stage_history for select to prc_user using (prc.is_member(workspace_id));
grant select on prc.consulting_stage_history to prc_user;

-- personal tables: your own rows only, and only in a workspace you belong to
create policy np_own on prc.notification_preferences for all to prc_user
  using (user_id = prc.current_user_id() and prc.is_member(workspace_id)) with check (user_id = prc.current_user_id() and prc.is_member(workspace_id));
grant select, insert, update on prc.notification_preferences to prc_user;
create policy n_read on prc.notifications for select to prc_user using (user_id = prc.current_user_id() and prc.is_member(workspace_id));
create policy n_upd on prc.notifications for update to prc_user using (user_id = prc.current_user_id()) with check (user_id = prc.current_user_id());
grant select on prc.notifications to prc_user;
grant update (read_at) on prc.notifications to prc_user;

revoke execute on all functions in schema prc from public;
grant execute on function prc.is_member(uuid), prc.is_admin(uuid), prc.current_user_id() to prc_user;
reset role;
