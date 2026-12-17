-- ===========================================================================
-- Agency OS outreach workflow, prospect import and revenue reporting (migration 0066).
--
-- Outreach: campaigns, drafts, human approval, duplicate prevention, suppression,
-- unsubscribe handling and an append-only communication audit trail.
-- THERE IS STILL NO SEND PATH. Approving a draft or a campaign records a human decision
-- and nothing more; delivery is a later, separately approved piece of work.
--
-- Import: prospects found by outside discovery (e.g. ChatGPT automations) are staged
-- through ONE function that dedupes through agency.upsert_company, and every imported
-- fact is stored as INFERRED -- an AI-supplied claim never becomes "verified" by import.
--
-- Reporting: potential / contracted / earned / collected / MRR, defined in the function
-- comment and in doc 78, plus a daily action list.
--
-- rollback:
--   DROP FUNCTION IF EXISTS agency.daily_actions(uuid), agency.revenue_summary(uuid),
--     agency.import_prospects(uuid,text,jsonb), agency.complete_follow_up(uuid,text),
--     agency.schedule_follow_up(uuid,uuid,date,text,uuid,uuid), agency.record_unsubscribe(uuid,text,text),
--     agency.create_draft(uuid,uuid,uuid,agency.division,text,text,uuid,uuid),
--     agency.approve_campaign(uuid), agency.create_campaign(uuid,text,agency.division,uuid,integer);
--   DROP TABLE IF EXISTS agency.import_batches, agency.follow_ups, agency.outreach_events CASCADE;
--   ALTER TABLE agency.outreach_drafts DROP COLUMN IF EXISTS campaign_id;
--   DROP TABLE IF EXISTS agency.campaigns CASCADE;
--   DROP INDEX IF EXISTS agency.agency_one_open_draft;
--   (restore agency.decide_draft from migration 0062 and the drafts constraint from 0062)
-- ===========================================================================

create table if not exists agency.campaigns (
  id          uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id   uuid not null references platform.tenants(id) on delete cascade,
  name        text not null check (length(btrim(name)) between 1 and 120),
  division    agency.division not null,
  offering_id uuid references agency.offerings(id) on delete set null,
  status      text not null default 'draft' check (status in ('draft','approved','paused','ended')),
  daily_limit integer not null default 10 check (daily_limit between 1 and 500),
  created_by  uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  created_at  timestamptz not null default now(),
  constraint agency_campaign_approval check (status <> 'approved' or (approved_by is not null and approved_at is not null))
);

alter table agency.outreach_drafts add column if not exists campaign_id uuid references agency.campaigns(id) on delete set null;
alter table agency.outreach_drafts drop constraint if exists agency_draft_decision_consistent;
-- A human approves (decided_by required). A rejection may be made by the SYSTEM (unsubscribe), so decided_by may be null there.
alter table agency.outreach_drafts add constraint agency_draft_decision_consistent check (
     (status = 'draft'    and decided_by is null and decided_at is null)
  or (status = 'approved' and decided_by is not null and decided_at is not null)
  or (status = 'rejected' and decided_at is not null));
create unique index if not exists agency_one_open_draft on agency.outreach_drafts (contact_id) where status = 'draft';

-- Communication audit trail: append-only, no message content, no personal data beyond ids.
create table if not exists agency.outreach_events (
  id         bigint generated always as identity primary key,
  tenant_id  uuid not null references platform.tenants(id) on delete cascade,
  company_id uuid references agency.companies(id) on delete set null,
  contact_id uuid references agency.contacts(id) on delete set null,
  draft_id   uuid references agency.outreach_drafts(id) on delete set null,
  kind       text not null check (kind in ('draft_created','approved','rejected','unsubscribe','campaign_approved')),
  actor      uuid references auth.users(id) on delete set null,
  detail     text check (detail is null or agency.is_safe_label(detail, 120)),
  created_at timestamptz not null default now()
);
create trigger outreach_events_immutable before update or delete on agency.outreach_events
  for each row execute function agency.deny_mutation();

create table if not exists agency.follow_ups (
  id             uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id      uuid not null references platform.tenants(id) on delete cascade,
  company_id     uuid not null references agency.companies(id) on delete cascade,
  opportunity_id uuid references agency.opportunities(id) on delete set null,
  contact_id     uuid references agency.contacts(id) on delete set null,
  due_on         date not null,
  reason         text not null check (agency.is_safe_label(reason, 120)),
  status         text not null default 'open' check (status in ('open','done','skipped')),
  created_by     uuid references auth.users(id) on delete set null,
  completed_at   timestamptz,
  created_at     timestamptz not null default now(),
  constraint agency_followup_done check ((status = 'open') = (completed_at is null))
);
create index if not exists agency_followups_due_idx on agency.follow_ups (tenant_id, due_on) where status = 'open';

create table if not exists agency.import_batches (
  id            uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id     uuid not null references platform.tenants(id) on delete cascade,
  source        text not null check (agency.is_safe_label(source, 60)),
  row_count     integer not null,
  created_count integer not null,
  matched_count integer not null,
  skipped_count integer not null,
  created_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now()
);

create trigger campaigns_audit    after insert or update or delete on agency.campaigns     for each row execute function audit.emit();
create trigger follow_ups_audit   after insert or update or delete on agency.follow_ups    for each row execute function audit.emit();
create trigger import_batches_audit after insert or update or delete on agency.import_batches for each row execute function audit.emit();

do $$
declare t text;
begin
  foreach t in array array['campaigns','outreach_events','follow_ups','import_batches'] loop
    execute format('alter table agency.%I enable row level security', t);
    execute format('alter table agency.%I force row level security', t);
    execute format('drop policy if exists %I on agency.%I', t || '_select', t);
    execute format($p$create policy %I on agency.%I for select to authenticated
      using (identity.has_permission(tenant_id, 'agency.company.read') or identity.is_platform_admin())$p$, t || '_select', t);
    execute format('grant select on agency.%I to authenticated', t);
  end loop;
end $$;

-- --- Campaigns ----------------------------------------------------------------
create or replace function agency.create_campaign(p_tenant uuid, p_name text, p_division agency.division,
  p_offering uuid default null, p_daily_limit integer default 10)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.company.manage') then
    raise exception 'insufficient privilege to create campaigns' using errcode = 'insufficient_privilege';
  end if;
  insert into agency.campaigns (tenant_id, name, division, offering_id, daily_limit, created_by)
  values (p_tenant, p_name, p_division, p_offering, p_daily_limit, auth.uid()) returning id into v_id;
  return v_id;
end; $$;

create or replace function agency.approve_campaign(p_campaign uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare c agency.campaigns;
begin
  select * into c from agency.campaigns where id = p_campaign;
  if not found then raise exception 'campaign not found' using errcode = 'no_data_found'; end if;
  if not identity.has_permission(c.tenant_id, 'agency.outreach.manage') then
    raise exception 'insufficient privilege to approve campaigns' using errcode = 'insufficient_privilege';
  end if;
  if c.status <> 'draft' then raise exception 'campaign is not a draft' using errcode = 'check_violation'; end if;
  update agency.campaigns set status = 'approved', approved_by = auth.uid(), approved_at = now() where id = p_campaign;
  insert into agency.outreach_events (tenant_id, kind, actor, detail) values (c.tenant_id, 'campaign_approved', auth.uid(), 'campaign approved');
end; $$;

-- --- Drafts: duplicate prevention, suppression, claim, compliance placeholders ------
create or replace function agency.create_draft(
  p_tenant uuid, p_company uuid, p_contact uuid, p_division agency.division,
  p_subject text, p_body text, p_campaign uuid default null, p_opportunity uuid default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_email extensions.citext; v_claim record; v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.company.manage') then
    raise exception 'insufficient privilege to draft outreach' using errcode = 'insufficient_privilege';
  end if;
  select email into v_email from agency.contacts where id = p_contact and company_id = p_company and tenant_id = p_tenant;
  if not found or v_email is null then
    raise exception 'contact not found for this company, or has no email address' using errcode = 'no_data_found';
  end if;
  if exists (select 1 from comms.suppression s where s.tenant_id = p_tenant and s.channel = 'email' and s.contact = v_email) then
    raise exception 'contact is on the suppression list' using errcode = 'check_violation';
  end if;
  select * into v_claim from agency.contact_claims
    where company_id = p_company and released_at is null and expires_at >= now();
  if not found or v_claim.division <> p_division then
    raise exception 'division % does not hold the active claim on this company', p_division using errcode = 'check_violation';
  end if;
  if coalesce(btrim(p_subject), '') = '' or length(p_subject) > 200 or length(p_body) > 10000 then
    raise exception 'subject is required (max 200) and body max 10000 characters' using errcode = 'check_violation';
  end if;
  -- CAN-SPAM: every commercial email must carry an opt-out and a postal address.
  if position('{{unsubscribe_link}}' in p_body) = 0 or position('{{postal_address}}' in p_body) = 0 then
    raise exception 'body must include {{unsubscribe_link}} and {{postal_address}}' using errcode = 'check_violation';
  end if;
  -- Duplicate prevention: one pending draft per contact (unique index) and no new draft within 30 days of an earlier one.
  if exists (select 1 from agency.outreach_drafts d where d.contact_id = p_contact
             and d.status in ('draft','approved') and d.created_at > now() - interval '30 days') then
    raise exception 'this contact already has a recent draft' using errcode = 'unique_violation';
  end if;
  insert into agency.outreach_drafts (tenant_id, company_id, opportunity_id, contact_id, division, subject, body, campaign_id, drafted_by)
  values (p_tenant, p_company, p_opportunity, p_contact, p_division, p_subject, p_body, p_campaign, auth.uid())
  returning id into v_id;
  insert into agency.outreach_events (tenant_id, company_id, contact_id, draft_id, kind, actor, detail)
  values (p_tenant, p_company, p_contact, v_id, 'draft_created', auth.uid(), 'draft created');
  return v_id;
end; $$;

-- Replaces the 0062 version: adds the campaign gate and writes the audit event.
create or replace function agency.decide_draft(p_draft uuid, p_approve boolean)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare d agency.outreach_drafts; v_email extensions.citext; v_claim record; v_camp text;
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
    if d.campaign_id is not null then
      select status into v_camp from agency.campaigns where id = d.campaign_id;
      if v_camp is distinct from 'approved' then
        raise exception 'the campaign has not been approved' using errcode = 'check_violation';
      end if;
    end if;
  end if;
  update agency.outreach_drafts
     set status = case when p_approve then 'approved' else 'rejected' end::agency.draft_status,
         decided_by = auth.uid(), decided_at = now()
   where id = p_draft;
  insert into agency.outreach_events (tenant_id, company_id, contact_id, draft_id, kind, actor, detail)
  values (d.tenant_id, d.company_id, d.contact_id, d.id, case when p_approve then 'approved' else 'rejected' end, auth.uid(),
          case when p_approve then 'approved by a person' else 'rejected by a person' end);
end; $$;

-- Unsubscribe: suppress the address, cancel anything unsent for it, log it. Safe to repeat.
create or replace function agency.record_unsubscribe(p_tenant uuid, p_email text, p_source text)
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare v_email extensions.citext := lower(btrim(p_email)); v_cancelled integer := 0; r record;
begin
  if not identity.has_permission(p_tenant, 'agency.outreach.manage') then
    raise exception 'insufficient privilege to record an unsubscribe' using errcode = 'insufficient_privilege';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or not agency.is_safe_label(p_source, 60) then
    raise exception 'a valid email address and a short source label are required' using errcode = 'check_violation';
  end if;
  insert into comms.suppression (tenant_id, channel, contact, reason)
  values (p_tenant, 'email', v_email, 'opt_out')
  on conflict (tenant_id, channel, contact) do update set reason = 'opt_out';
  for r in select c.id contact_id, c.company_id from agency.contacts c where c.tenant_id = p_tenant and c.email = v_email loop
    update agency.outreach_drafts set status = 'rejected', decided_at = now()
     where contact_id = r.contact_id and status in ('draft','approved');
    get diagnostics v_cancelled = row_count;
    insert into agency.outreach_events (tenant_id, company_id, contact_id, kind, actor, detail)
    values (p_tenant, r.company_id, r.contact_id, 'unsubscribe', auth.uid(), p_source);
  end loop;
  return v_cancelled;
end; $$;

-- --- Follow-ups ---------------------------------------------------------------
create or replace function agency.schedule_follow_up(p_tenant uuid, p_company uuid, p_due_on date, p_reason text,
  p_contact uuid default null, p_opportunity uuid default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid; v_email extensions.citext;
begin
  if not identity.has_permission(p_tenant, 'agency.company.manage') then
    raise exception 'insufficient privilege to schedule follow-ups' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from agency.companies where id = p_company and tenant_id = p_tenant) then
    raise exception 'company not found in this tenant' using errcode = 'no_data_found';
  end if;
  if p_due_on < current_date then
    raise exception 'follow-up date is in the past' using errcode = 'check_violation';
  end if;
  if p_contact is not null then
    select email into v_email from agency.contacts where id = p_contact and tenant_id = p_tenant and company_id = p_company;
    if not found then raise exception 'contact not found for this company' using errcode = 'no_data_found'; end if;
    if exists (select 1 from comms.suppression s where s.tenant_id = p_tenant and s.channel = 'email' and s.contact = v_email) then
      raise exception 'contact is on the suppression list' using errcode = 'check_violation';
    end if;
  end if;
  insert into agency.follow_ups (tenant_id, company_id, opportunity_id, contact_id, due_on, reason, created_by)
  values (p_tenant, p_company, p_opportunity, p_contact, p_due_on, p_reason, auth.uid()) returning id into v_id;
  return v_id;
end; $$;

create or replace function agency.complete_follow_up(p_follow_up uuid, p_status text default 'done') returns void
language plpgsql volatile security definer set search_path = '' as $$
declare f agency.follow_ups;
begin
  select * into f from agency.follow_ups where id = p_follow_up;
  if not found then raise exception 'follow-up not found' using errcode = 'no_data_found'; end if;
  if not identity.has_permission(f.tenant_id, 'agency.company.manage') then
    raise exception 'insufficient privilege to update follow-ups' using errcode = 'insufficient_privilege';
  end if;
  if p_status not in ('done','skipped') or f.status <> 'open' then
    raise exception 'follow-up must be open and be completed as done or skipped' using errcode = 'check_violation';
  end if;
  update agency.follow_ups set status = p_status, completed_at = now() where id = p_follow_up;
end; $$;

-- --- Import (e.g. prospects found by ChatGPT discovery automations) --------------
-- Row shape: {"legal_name","website","city","region","identifiers":[{"kind","value"}],
--             "contact":{"full_name","role_title","email"}, "facts":[{"area","statement","source_url"}]}
-- Every imported fact is stored as INFERRED, whatever the source claims.
create or replace function agency.import_prospects(p_tenant uuid, p_source text, p_rows jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  r jsonb; f jsonb; v_id uuid; v_before bigint; v_after bigint; v_email extensions.citext;
  v_created int := 0; v_matched int := 0; v_skipped int := 0; v_contacts int := 0; v_facts int := 0; v_suppressed int := 0;
  v_total int;
begin
  if not identity.has_permission(p_tenant, 'agency.company.manage') then
    raise exception 'insufficient privilege to import prospects' using errcode = 'insufficient_privilege';
  end if;
  if not agency.is_safe_label(p_source, 60) then
    raise exception 'source must be a short label' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 or jsonb_array_length(p_rows) > 1000 then
    raise exception 'rows must be an array of 1 to 1000 prospects' using errcode = 'check_violation';
  end if;
  v_total := jsonb_array_length(p_rows);
  for r in select * from jsonb_array_elements(p_rows) loop
    begin
      if coalesce(btrim(r->>'legal_name'), '') = '' then v_skipped := v_skipped + 1; continue; end if;
      select count(*) into v_before from agency.companies where tenant_id = p_tenant;
      v_id := agency.upsert_company(p_tenant, btrim(r->>'legal_name'), coalesce(r->'identifiers', '[]'::jsonb),
                                    r->>'website', r->>'city', r->>'region');
      select count(*) into v_after from agency.companies where tenant_id = p_tenant;
      if v_after > v_before then v_created := v_created + 1; else v_matched := v_matched + 1; end if;

      v_email := lower(btrim(r->'contact'->>'email'));
      if v_email is not null and v_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
        if exists (select 1 from comms.suppression s where s.tenant_id = p_tenant and s.channel = 'email' and s.contact = v_email) then
          v_suppressed := v_suppressed + 1;
        else
          insert into agency.contacts (tenant_id, company_id, full_name, role_title, email, source_url)
          values (p_tenant, v_id, r->'contact'->>'full_name', r->'contact'->>'role_title', v_email, null)
          on conflict (tenant_id, company_id, email) do nothing;
          if found then v_contacts := v_contacts + 1; end if;
        end if;
      end if;

      for f in select * from jsonb_array_elements(coalesce(r->'facts', '[]'::jsonb)) loop
        if coalesce(btrim(f->>'statement'), '') <> '' then
          insert into agency.company_facts (tenant_id, company_id, area, statement, kind, source_url, confidence, evidence)
          values (p_tenant, v_id,
            case when f->>'area' in ('website','booking','crm','marketing','reviews','expansion','vacancies','fleet','operations','technology','decision_maker')
                 then f->>'area' else 'other' end,
            left(f->>'statement', 1000), 'inferred', f->>'source_url', 0.50, 'imported from ' || p_source);
          v_facts := v_facts + 1;
        end if;
      end loop;
    exception when others then
      v_skipped := v_skipped + 1;     -- the row's partial writes are rolled back with this sub-transaction
    end;
  end loop;
  insert into agency.import_batches (tenant_id, source, row_count, created_count, matched_count, skipped_count, created_by)
  values (p_tenant, p_source, v_total, v_created, v_matched, v_skipped, auth.uid());
  return jsonb_build_object('rows', v_total, 'created', v_created, 'matched_existing', v_matched, 'skipped', v_skipped,
    'contacts_added', v_contacts, 'contacts_suppressed', v_suppressed, 'facts_added_as_inferred', v_facts);
end; $$;

-- --- Revenue summary -----------------------------------------------------------
-- potential_*: open opportunities (not won/lost/disqualified), from each one's LATEST score; weighted = x win probability.
-- contracted: ACCEPTED quotes, one-time and setup lines only (deposits are part of a price; recurring lines are in MRR).
-- mrr: active recurring_revenue contracts today.
-- earned_uncollected: placements whose retention period is met but are not yet marked paid.
-- collected: net cash recorded in revenue_events (refunds are negative); month_to_date is the calendar month.
create or replace function agency.revenue_summary(p_tenant uuid)
returns table(metric text, cents bigint) language plpgsql stable security definer set search_path = '' as $$
begin
  if not identity.has_permission(p_tenant, 'agency.revenue.read') then
    raise exception 'insufficient privilege to read revenue' using errcode = 'insufficient_privilege';
  end if;
  return query
  with latest as (
    select distinct on (s.opportunity_id) s.opportunity_id, s.est_revenue_cents, s.win_probability
    from agency.opportunity_scores s where s.tenant_id = p_tenant order by s.opportunity_id, s.created_at desc, s.id desc),
  open_opps as (
    select l.* from latest l join agency.opportunities o on o.id = l.opportunity_id
    where o.stage not in ('won','lost','disqualified'))
  select 'potential_open_cents', coalesce((select sum(est_revenue_cents) from open_opps), 0)::bigint
  union all select 'potential_weighted_cents', coalesce((select round(sum(est_revenue_cents * win_probability / 100.0)) from open_opps), 0)::bigint
  union all select 'contracted_cents', coalesce((select sum(l.amount_cents * l.quantity) from agency.quote_lines l
      join agency.quotes q on q.id = l.quote_id where q.tenant_id = p_tenant and q.status = 'accepted'
      and l.kind in ('one_time','setup')), 0)::bigint
  union all select 'mrr_cents', coalesce((select sum(monthly_cents) from agency.recurring_revenue
      where tenant_id = p_tenant and started_on <= current_date and (ended_on is null or ended_on >= current_date)), 0)::bigint
  union all select 'earned_uncollected_cents', coalesce((select sum(fee_cents) from agency.placements
      where tenant_id = p_tenant and status = 'retention_met'), 0)::bigint
  union all select 'collected_cents', coalesce((select sum(amount_cents) from agency.revenue_events where tenant_id = p_tenant), 0)::bigint
  union all select 'collected_month_to_date_cents', coalesce((select sum(amount_cents) from agency.revenue_events
      where tenant_id = p_tenant and received_on >= date_trunc('month', current_date)::date), 0)::bigint;
end; $$;

-- --- Daily action center -------------------------------------------------------
create or replace function agency.daily_actions(p_tenant uuid)
returns table(priority integer, kind text, company_id uuid, detail text, due_on date)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not identity.has_permission(p_tenant, 'agency.company.read') then
    raise exception 'insufficient privilege to read the action center' using errcode = 'insufficient_privilege';
  end if;
  return query
  select 1, 'follow_up', f.company_id, f.reason, f.due_on from agency.follow_ups f
    where f.tenant_id = p_tenant and f.status = 'open' and f.due_on <= current_date
  union all
  select 2, 'approve_draft', d.company_id, d.division::text, d.created_at::date from agency.outreach_drafts d
    where d.tenant_id = p_tenant and d.status = 'draft'
  union all
  select 3, 'placement_retention_due', p.carrier_company_id, p.classification, p.retention_due_on from agency.placements p
    where p.tenant_id = p_tenant and p.status = 'started' and p.retention_due_on <= current_date + 7
  union all
  select 4, 'claim_expiring', c.company_id, c.division::text, c.expires_at::date from agency.contact_claims c
    where c.tenant_id = p_tenant and c.released_at is null and c.expires_at <= now() + interval '7 days'
  union all
  (select 5, 'top_opportunity', o.company_id, 'priority ' || s.priority::text, null::date
     from agency.opportunities o
     join lateral (select x.priority from agency.opportunity_scores x where x.opportunity_id = o.id order by x.created_at desc, x.id desc limit 1) s on true
     where o.tenant_id = p_tenant and o.stage in ('identified','qualified') order by s.priority desc limit 10)
  order by 1, 5 nulls last;
end; $$;

do $$
declare f text;
begin
  foreach f in array array[
    'agency.create_campaign(uuid,text,agency.division,uuid,integer)',
    'agency.approve_campaign(uuid)',
    'agency.create_draft(uuid,uuid,uuid,agency.division,text,text,uuid,uuid)',
    'agency.decide_draft(uuid,boolean)',
    'agency.record_unsubscribe(uuid,text,text)',
    'agency.schedule_follow_up(uuid,uuid,date,text,uuid,uuid)',
    'agency.complete_follow_up(uuid,text)',
    'agency.import_prospects(uuid,text,jsonb)',
    'agency.revenue_summary(uuid)',
    'agency.daily_actions(uuid)']
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
