-- ===========================================================================
-- prc_0003_resume_letters — private résumé, approved résumé facts and saved cover
-- letters. Requires prc_0001_core and prc_0002_mvp_tables. Adds objects only; no
-- existing row or column is changed.
--
-- NOT APPLIED ANYWHERE until the owner approves it. The app runs without it and
-- says the feature is not switched on.
--
-- Files live in the database (at most 5 MB each, one per workspace), so there is no
-- storage bucket, public URL or new service. Replacing overwrites the bytes and
-- deleting removes them; database backups keep older copies until they expire.
--
-- rollback (destroys uploaded résumés, facts and saved letters only):
--   set role prc_app;
--   drop table prc.cover_letters, prc.resume_facts, prc.resumes, prc.review_generations;
--   drop function prc.bump_review();
--   alter table prc.opportunities drop constraint opportunities_id_workspace_key;
--   reset role;
-- ===========================================================================
set role prc_app;

alter table prc.opportunities add constraint opportunities_id_workspace_key unique (id, workspace_id);

-- One row per workspace. It survives deletion (emptied) so versions never repeat.
create table prc.resumes (
  workspace_id   uuid primary key references prc.workspaces(id) on delete cascade,
  version        int not null check (version > 0),
  filename       text check (length(filename) between 1 and 160),
  content        bytea check (octet_length(content) between 1 and 5242880),
  extracted_text text check (length(extracted_text) <= 60000),
  uploaded_by    uuid,
  uploaded_at    timestamptz,
  check ((content is null) = (filename is null)),
  check (content is not null or extracted_text is null)
);

-- Only text the user chose or typed. Nothing is written here by extraction alone.
create table prc.resume_facts (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references prc.workspaces(id) on delete cascade,
  fact           text not null check (length(fact) between 1 and 600),
  resume_version int,
  created_at     timestamptz not null default now(),
  unique (workspace_id, fact)
);

create table prc.cover_letters (
  opportunity_id uuid primary key,
  workspace_id   uuid not null references prc.workspaces(id) on delete cascade,
  body           text not null check (length(body) between 1 and 6000),
  facts_used     jsonb not null default '[]',
  resume_version int,
  approved_at    timestamptz,
  -- The review generation the user was looking at when they approved.
  review_basis   text,
  updated_at     timestamptz not null default now(),
  foreign key (opportunity_id, workspace_id) references prc.opportunities(id, workspace_id) on delete cascade
);

-- Counts every change to a workspace's facts or résumé. It only moves forward, so an
-- approval can never come back to life by restoring an earlier state. No foreign key:
-- the triggers also run while a workspace is being deleted.
create table prc.review_generations (
  workspace_id uuid primary key,
  generation   bigint not null
);
create function prc.bump_review() returns trigger language plpgsql security definer set search_path = '' as $$
declare ws uuid := case when tg_op = 'DELETE' then old.workspace_id else new.workspace_id end;
begin
  insert into prc.review_generations as g values (ws, 1)
    on conflict (workspace_id) do update set generation = g.generation + 1;
  return null;
end $$;
revoke all on function prc.bump_review() from public;
create trigger t_review after insert or update or delete on prc.resume_facts for each row execute function prc.bump_review();
create trigger t_review after insert or update or delete on prc.resumes for each row execute function prc.bump_review();

create trigger t_touch before update on prc.cover_letters for each row execute function prc.touch();
create trigger t_lock before update on prc.resumes for each row execute function prc.lock_ownership();
create trigger t_lock before update on prc.cover_letters for each row execute function prc.lock_ownership();

alter table prc.resumes enable row level security;
alter table prc.resume_facts enable row level security;
alter table prc.cover_letters enable row level security;
alter table prc.review_generations enable row level security;
revoke all on prc.review_generations from public;
create policy review_generations_member on prc.review_generations for select to prc_user using (prc.is_member(workspace_id));
grant select on prc.review_generations to prc_user;
revoke all on prc.resumes, prc.resume_facts, prc.cover_letters from public;

do $$ declare t text; begin
  foreach t in array array['resumes','resume_facts','cover_letters'] loop
    execute format('create policy %I_member on prc.%I for all to prc_user using (prc.is_member(workspace_id)) with check (prc.is_member(workspace_id))', t, t);
  end loop;
end $$;
grant select, insert on prc.resumes to prc_user;
grant update (version, filename, content, extracted_text, uploaded_by, uploaded_at) on prc.resumes to prc_user;
grant select, insert, delete on prc.resume_facts to prc_user;
grant select, insert on prc.cover_letters to prc_user;
grant update (body, facts_used, resume_version, approved_at, review_basis) on prc.cover_letters to prc_user;
reset role;
