-- ===========================================================================
-- HLG Agency OS core (schema `agency`) — doc 76.
--
-- ONE company record per business, many commercial opportunities per company,
-- one division at a time allowed to contact it, and a human approval step
-- before any outreach draft can be marked approved.
--
-- WHAT THIS MIGRATION DOES NOT DO (on purpose):
--  * It contains NO send path. Nothing here can email, text or call anyone.
--    Approving a draft only records the approval; a later, separately
--    approved migration/worker owns delivery (via comms.*).
--  * It references NO driver-candidate data. Candidates live in the HSCS
--    Driver Recruitment project and are never joined or copied here.
--  * It invents no data. Every table starts empty; the offerings catalog is
--    empty until the CEO sets prices.
--
-- Reuses: platform.tenants, identity.* permissions, audit.emit(),
-- platform.set_updated_at(), comms.suppression (checked at approval time).
--
-- rollback:
--   DROP SCHEMA IF EXISTS agency CASCADE;
--   DELETE FROM identity.role_permissions WHERE permission_key LIKE 'agency.%';
--   DELETE FROM identity.permissions      WHERE key            LIKE 'agency.%';
-- ===========================================================================

create schema if not exists agency;
comment on schema agency is 'HLG Agency OS: company-centric commercial pipeline. NOT exposed via PostgREST. No driver-candidate data.';
revoke all on schema agency from public, anon, authenticated;
grant usage on schema agency to authenticated;
alter default privileges in schema agency revoke all on tables from public;
alter default privileges in schema agency revoke all on functions from public;

-- --- Divisions (the 11 commercial divisions) -------------------------------
do $$ begin
  create type agency.division as enum (
    'web','marketing','digital_products','ai_automation','transformation',
    'logistics_consulting','driver_recruitment','transport_software',
    'sports_tech','sports_media','affiliate');
exception when duplicate_object then null; end $$;

do $$ begin create type agency.fact_kind as enum ('verified','inferred'); exception when duplicate_object then null; end $$;
do $$ begin create type agency.draft_status as enum ('draft','approved','rejected'); exception when duplicate_object then null; end $$;
do $$ begin create type agency.opp_stage as enum
  ('identified','qualified','contacted','replied','meeting','proposal','won','lost','disqualified');
exception when duplicate_object then null; end $$;
do $$ begin create type agency.billing_type as enum ('one_time','recurring','commission'); exception when duplicate_object then null; end $$;

-- --- Companies: ONE row per business ---------------------------------------
create table if not exists agency.companies (
  id           uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id    uuid not null references platform.tenants(id) on delete cascade,
  legal_name   text not null check (length(btrim(legal_name)) > 0),
  display_name text,
  website      text,
  city         text,
  region       text,
  merged_into  uuid references agency.companies(id),   -- dedupe = merge, never delete
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint agency_companies_not_self_merged check (merged_into is null or merged_into <> id)
);
create index if not exists agency_companies_tenant_idx on agency.companies (tenant_id) where merged_into is null;

-- Duplicate guard: the same DOT#, domain, phone or place id can exist once per tenant.
create table if not exists agency.company_identifiers (
  id         uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id  uuid not null references platform.tenants(id) on delete cascade,
  company_id uuid not null references agency.companies(id) on delete cascade,
  kind       text not null check (kind in ('dot_number','mc_number','domain','phone','place_id','email_domain')),
  value      extensions.citext not null check (length(btrim(value::text)) > 0),
  created_at timestamptz not null default now(),
  constraint agency_identifier_unique unique (tenant_id, kind, value)
);

-- --- Facts: verified vs inferred, with evidence ----------------------------
create table if not exists agency.company_facts (
  id          uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id   uuid not null references platform.tenants(id) on delete cascade,
  company_id  uuid not null references agency.companies(id) on delete cascade,
  area        text not null check (area in ('website','booking','crm','marketing','reviews','expansion',
                'vacancies','fleet','operations','technology','decision_maker','other')),
  statement   text not null,
  kind        agency.fact_kind not null,
  source_url  text,
  verified_at timestamptz,
  evidence    text,
  confidence  numeric(3,2) check (confidence between 0 and 1),
  created_at  timestamptz not null default now(),
  -- A "verified" fact must be provable: source + date. Otherwise it is only an inference.
  constraint agency_verified_needs_proof check
    (kind <> 'verified' or (source_url is not null and verified_at is not null))
);
create index if not exists agency_facts_company_idx on agency.company_facts (company_id);

-- --- Contacts: business decision-makers only -------------------------------
create table if not exists agency.contacts (
  id         uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id  uuid not null references platform.tenants(id) on delete cascade,
  company_id uuid not null references agency.companies(id) on delete cascade,
  full_name  text,
  role_title text,
  email      extensions.citext,
  phone      text,
  source_url text,
  created_at timestamptz not null default now(),
  constraint agency_contacts_unique_email unique (tenant_id, company_id, email)
);

-- --- Catalog (empty until the CEO sets prices) -----------------------------
create table if not exists agency.offerings (
  id                uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id         uuid not null references platform.tenants(id) on delete cascade,
  key               extensions.citext not null check (key ~ '^[a-z][a-z0-9_]{2,63}$'),
  name              text not null,
  division          agency.division not null,
  billing_type      agency.billing_type not null,
  list_price_cents  bigint check (list_price_cents >= 0),     -- null = CEO has not set a price
  delivery_ready    boolean not null default false,
  active            boolean not null default false,
  created_at        timestamptz not null default now(),
  constraint agency_offerings_unique unique (tenant_id, key)
);

-- --- Opportunities: company x offering -------------------------------------
create table if not exists agency.opportunities (
  id          uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id   uuid not null references platform.tenants(id) on delete cascade,
  company_id  uuid not null references agency.companies(id) on delete cascade,
  offering_id uuid not null references agency.offerings(id) on delete restrict,
  stage       agency.opp_stage not null default 'identified',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint agency_opportunity_unique unique (company_id, offering_id)
);
create index if not exists agency_opps_stage_idx on agency.opportunities (tenant_id, stage);

-- Versioned scores. Factors 0-100; priority is computed, never typed in.
create table if not exists agency.opportunity_scores (
  id                   uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id            uuid not null references platform.tenants(id) on delete cascade,
  opportunity_id       uuid not null references agency.opportunities(id) on delete cascade,
  scoring_version      text not null default 'v1',
  fit                  smallint not null check (fit between 0 and 100),
  purchase_readiness   smallint not null check (purchase_readiness between 0 and 100),
  recurring_potential  smallint not null check (recurring_potential between 0 and 100),
  speed_to_payment     smallint not null check (speed_to_payment between 0 and 100),  -- 100 = paid fastest
  delivery_readiness   smallint not null check (delivery_readiness between 0 and 100),
  win_probability      smallint not null check (win_probability between 0 and 100),
  est_revenue_cents    bigint not null check (est_revenue_cents >= 0),
  rationale            text not null,                     -- must say why; no unexplained numbers
  -- Weights favour immediate collected revenue (readiness, speed, probability).
  priority             numeric(6,2) generated always as (
      fit * 0.15 + purchase_readiness * 0.20 + recurring_potential * 0.10
    + speed_to_payment * 0.20 + delivery_readiness * 0.10 + win_probability * 0.25) stored,
  scored_by            uuid references auth.users(id) on delete set null,
  created_at           timestamptz not null default now()
);
create index if not exists agency_scores_opp_idx on agency.opportunity_scores (opportunity_id, created_at desc);

-- --- One division at a time may contact a company --------------------------
create table if not exists agency.contact_claims (
  id          uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id   uuid not null references platform.tenants(id) on delete cascade,
  company_id  uuid not null references agency.companies(id) on delete cascade,
  division    agency.division not null,
  claimed_by  uuid references auth.users(id) on delete set null,
  claimed_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  released_at timestamptz
);
create unique index if not exists agency_one_active_claim
  on agency.contact_claims (company_id) where released_at is null;

-- --- Outreach approval queue (records approval only; cannot send) ----------
create table if not exists agency.outreach_drafts (
  id             uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id      uuid not null references platform.tenants(id) on delete cascade,
  company_id     uuid not null references agency.companies(id) on delete cascade,
  opportunity_id uuid references agency.opportunities(id) on delete set null,
  contact_id     uuid not null references agency.contacts(id) on delete cascade,
  division       agency.division not null,
  subject        text not null,
  body           text not null,
  status         agency.draft_status not null default 'draft',
  drafted_by     uuid references auth.users(id) on delete set null,
  decided_by     uuid references auth.users(id) on delete set null,
  decided_at     timestamptz,
  created_at     timestamptz not null default now(),
  constraint agency_draft_decision_consistent check
    ((status = 'draft' and decided_by is null) or (status <> 'draft' and decided_by is not null and decided_at is not null))
);

-- --- Pipeline history (append-only) ----------------------------------------
create table if not exists agency.pipeline_events (
  id             bigint generated always as identity primary key,
  tenant_id      uuid not null references platform.tenants(id) on delete cascade,
  opportunity_id uuid not null references agency.opportunities(id) on delete cascade,
  from_stage     agency.opp_stage,
  to_stage       agency.opp_stage not null,
  actor          uuid references auth.users(id) on delete set null,
  note           text,
  created_at     timestamptz not null default now()
);

-- --- Revenue: COLLECTED cash only, immutable -------------------------------
create table if not exists agency.revenue_events (
  id             uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id      uuid not null references platform.tenants(id) on delete cascade,
  company_id     uuid not null references agency.companies(id) on delete restrict,
  opportunity_id uuid references agency.opportunities(id) on delete set null,
  amount_cents   bigint not null check (amount_cents <> 0),   -- negative = refund / reversal
  kind           text not null check (kind in ('payment','refund','commission','affiliate')),
  external_ref   text not null,                               -- invoice / processor reference (required: no unreferenced money)
  received_on    date not null,
  recorded_by    uuid references auth.users(id) on delete set null,
  created_at     timestamptz not null default now(),
  constraint agency_revenue_ref_unique unique (tenant_id, external_ref)
);

create table if not exists agency.recurring_revenue (
  id            uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id     uuid not null references platform.tenants(id) on delete cascade,
  company_id    uuid not null references agency.companies(id) on delete restrict,
  offering_id   uuid references agency.offerings(id) on delete set null,
  monthly_cents bigint not null check (monthly_cents > 0),
  started_on    date not null,
  ended_on      date,
  created_at    timestamptz not null default now(),
  constraint agency_recurring_dates check (ended_on is null or ended_on >= started_on)
);

-- --- Triggers: updated_at, audit, immutability -----------------------------
create trigger companies_set_updated_at before update on agency.companies
  for each row execute function platform.set_updated_at();
create trigger opportunities_set_updated_at before update on agency.opportunities
  for each row execute function platform.set_updated_at();

create trigger companies_audit     after insert or update or delete on agency.companies       for each row execute function audit.emit();
create trigger identifiers_audit   after insert or update or delete on agency.company_identifiers for each row execute function audit.emit();
create trigger opportunities_audit after insert or update or delete on agency.opportunities   for each row execute function audit.emit();
create trigger claims_audit        after insert or update or delete on agency.contact_claims  for each row execute function audit.emit();
create trigger drafts_audit        after insert or update or delete on agency.outreach_drafts for each row execute function audit.emit();
create trigger revenue_audit       after insert or update or delete on agency.revenue_events  for each row execute function audit.emit();
create trigger recurring_audit     after insert or update or delete on agency.recurring_revenue for each row execute function audit.emit();

create or replace function agency.deny_mutation() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception '% on agency.% is not allowed: this table is append-only', tg_op, tg_table_name
    using errcode = 'insufficient_privilege';
end; $$;
create trigger revenue_immutable before update or delete on agency.revenue_events
  for each row execute function agency.deny_mutation();
create trigger pipeline_immutable before update or delete on agency.pipeline_events
  for each row execute function agency.deny_mutation();

-- --- Row level security: every table, forced -------------------------------
do $$
declare t text;
begin
  foreach t in array array['companies','company_identifiers','company_facts','contacts','offerings',
    'opportunities','opportunity_scores','contact_claims','outreach_drafts','pipeline_events',
    'revenue_events','recurring_revenue']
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
-- Revenue is more sensitive than the pipeline: tighten its read policy.
drop policy if exists revenue_events_select on agency.revenue_events;
create policy revenue_events_select on agency.revenue_events for select to authenticated
  using (identity.has_permission(tenant_id, 'agency.revenue.read') or identity.is_platform_admin());
drop policy if exists recurring_revenue_select on agency.recurring_revenue;
create policy recurring_revenue_select on agency.recurring_revenue for select to authenticated
  using (identity.has_permission(tenant_id, 'agency.revenue.read') or identity.is_platform_admin());
-- No INSERT/UPDATE/DELETE grants: all writes go through the functions below.

-- --- Write path (security definer, permission-checked) ---------------------

-- Find-or-create a company by identifiers. Returns the surviving company id.
create or replace function agency.upsert_company(
  p_tenant uuid, p_legal_name text, p_identifiers jsonb default '[]'::jsonb,
  p_website text default null, p_city text default null, p_region text default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid; r record;
begin
  if not identity.has_permission(p_tenant, 'agency.company.manage') then
    raise exception 'insufficient privilege to write companies' using errcode = 'insufficient_privilege';
  end if;
  -- Match on any identifier already known; follow merges to the survivor.
  for r in select (e->>'kind') k, (e->>'value') v from jsonb_array_elements(p_identifiers) e loop
    select coalesce(c.merged_into, c.id) into v_id
      from agency.company_identifiers i join agency.companies c on c.id = i.company_id
      where i.tenant_id = p_tenant and i.kind = r.k and i.value = r.v::extensions.citext;
    exit when v_id is not null;
  end loop;
  if v_id is null then
    insert into agency.companies (tenant_id, legal_name, website, city, region)
    values (p_tenant, p_legal_name, p_website, p_city, p_region) returning id into v_id;
  end if;
  for r in select (e->>'kind') k, (e->>'value') v from jsonb_array_elements(p_identifiers) e loop
    insert into agency.company_identifiers (tenant_id, company_id, kind, value)
    values (p_tenant, v_id, r.k, r.v::extensions.citext)
    on conflict (tenant_id, kind, value) do nothing;
  end loop;
  return v_id;
end; $$;

-- Claim the right to contact a company for ONE division. Fails if another division holds it.
create or replace function agency.claim_company(p_company uuid, p_division agency.division, p_days integer default 30)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_tenant uuid; v_held record; v_id uuid;
begin
  select tenant_id into v_tenant from agency.companies where id = p_company and merged_into is null;
  if not found then raise exception 'company % not found', p_company using errcode = 'no_data_found'; end if;
  if not identity.has_permission(v_tenant, 'agency.company.manage') then
    raise exception 'insufficient privilege to claim companies' using errcode = 'insufficient_privilege';
  end if;
  update agency.contact_claims set released_at = now()
    where company_id = p_company and released_at is null and expires_at < now();
  select * into v_held from agency.contact_claims where company_id = p_company and released_at is null;
  if found then
    if v_held.division = p_division then return v_held.id; end if;
    raise exception 'company is already claimed by division % until %', v_held.division, v_held.expires_at
      using errcode = 'unique_violation';
  end if;
  insert into agency.contact_claims (tenant_id, company_id, division, claimed_by, expires_at)
  values (v_tenant, p_company, p_division, auth.uid(), now() + make_interval(days => p_days))
  returning id into v_id;
  return v_id;
end; $$;

-- Record the human decision on a draft. Does NOT send. Refuses suppressed contacts
-- and companies claimed by another division.
create or replace function agency.decide_draft(p_draft uuid, p_approve boolean)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare d agency.outreach_drafts; v_email extensions.citext; v_claim record;
begin
  select * into d from agency.outreach_drafts where id = p_draft;
  if not found then raise exception 'draft % not found', p_draft using errcode = 'no_data_found'; end if;
  if not identity.has_permission(d.tenant_id, 'agency.outreach.manage') then
    raise exception 'insufficient privilege to approve outreach' using errcode = 'insufficient_privilege';
  end if;
  if d.status <> 'draft' then
    raise exception 'draft already decided' using errcode = 'check_violation';
  end if;
  if p_approve then
    select email into v_email from agency.contacts where id = d.contact_id;
    if v_email is null then
      raise exception 'contact has no email address' using errcode = 'check_violation';
    end if;
    if exists (select 1 from comms.suppression s
               where s.tenant_id = d.tenant_id and s.channel = 'email' and s.contact = v_email) then
      raise exception 'contact is on the suppression list' using errcode = 'check_violation';
    end if;
    select * into v_claim from agency.contact_claims
      where company_id = d.company_id and released_at is null and expires_at >= now();
    if not found or v_claim.division <> d.division then
      raise exception 'division % does not hold the active claim on this company', d.division
        using errcode = 'check_violation';
    end if;
  end if;
  update agency.outreach_drafts
     set status = case when p_approve then 'approved' else 'rejected' end::agency.draft_status,
         decided_by = auth.uid(), decided_at = now()
   where id = p_draft;
end; $$;

-- Record COLLECTED money. Refuses a repeat of the same external reference.
create or replace function agency.record_revenue(
  p_tenant uuid, p_company uuid, p_amount_cents bigint, p_kind text,
  p_external_ref text, p_received_on date, p_opportunity uuid default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.revenue.manage') then
    raise exception 'insufficient privilege to record revenue' using errcode = 'insufficient_privilege';
  end if;
  insert into agency.revenue_events (tenant_id, company_id, opportunity_id, amount_cents, kind, external_ref, received_on, recorded_by)
  values (p_tenant, p_company, p_opportunity, p_amount_cents, p_kind, p_external_ref, p_received_on, auth.uid())
  returning id into v_id;
  return v_id;
end; $$;

-- Move an opportunity and write the history row in one step.
create or replace function agency.move_stage(p_opportunity uuid, p_to agency.opp_stage, p_note text default null)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare o agency.opportunities;
begin
  select * into o from agency.opportunities where id = p_opportunity;
  if not found then raise exception 'opportunity % not found', p_opportunity using errcode = 'no_data_found'; end if;
  if not identity.has_permission(o.tenant_id, 'agency.company.manage') then
    raise exception 'insufficient privilege to move opportunities' using errcode = 'insufficient_privilege';
  end if;
  insert into agency.pipeline_events (tenant_id, opportunity_id, from_stage, to_stage, actor, note)
  values (o.tenant_id, o.id, o.stage, p_to, auth.uid(), p_note);
  update agency.opportunities set stage = p_to where id = p_opportunity;
end; $$;

do $$
declare f text;
begin
  foreach f in array array[
    'agency.upsert_company(uuid,text,jsonb,text,text,text)',
    'agency.claim_company(uuid,agency.division,integer)',
    'agency.decide_draft(uuid,boolean)',
    'agency.record_revenue(uuid,uuid,bigint,text,text,date,uuid)',
    'agency.move_stage(uuid,agency.opp_stage,text)']
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- --- Permissions ------------------------------------------------------------
insert into identity.permissions (key, description, scope) values
  ('agency.company.read',             'Read companies, opportunities, claims and drafts.', 'tenant'),
  ('agency.company.manage',            'Create/merge companies, claim companies, move opportunities.', 'tenant'),
  ('agency.outreach.manage', 'Approve or reject an outreach draft (human decision).', 'tenant'),
  ('agency.revenue.read',     'Read collected and recurring revenue.', 'tenant'),
  ('agency.revenue.manage',   'Record collected revenue.', 'tenant')
on conflict (key) do nothing;

insert into identity.role_permissions (role_key, permission_key) values
  ('tenant_owner','agency.company.read'),('tenant_owner','agency.company.manage'),('tenant_owner','agency.outreach.manage'),
  ('tenant_owner','agency.revenue.read'),('tenant_owner','agency.revenue.manage'),
  ('tenant_admin','agency.company.read'),('tenant_admin','agency.company.manage'),('tenant_admin','agency.outreach.manage'),
  ('tenant_admin','agency.revenue.read'),
  ('manager','agency.company.read'),('manager','agency.company.manage'),
  ('staff','agency.company.read'),
  ('viewer','agency.company.read')
on conflict do nothing;
