-- HL-BOS 0067: Agency commercial values, engine-aligned stages, settings, AI usage.
--
-- Brings the agency schema in line with the engine in packages/agency-os (reviewed in doc 86):
--   * the 12 pipeline stages
--   * structured opportunity estimates (lines) with the same rules the engine enforces
--   * per-tenant scoring/AI/sending settings (weights are configuration, not code)
--   * an AI usage ledger (tokens and cost, with the reason when a template answered)
--   * an index on every foreign key in the agency schema (the Supabase advisor flagged them)
--
-- Additive only. Nothing in 0062-0066 is dropped or rewritten. Not applied to production.
-- Reuses: platform.tenants, identity.has_permission(), audit.emit(), agency.is_safe_label().
--
-- rollback: drop function if exists agency.record_ai_usage(uuid,text,text,text,integer,integer,integer,text);
--           drop function if exists agency.save_settings(uuid,jsonb,jsonb,integer);
--           drop function if exists agency.set_opportunity_lines(uuid,jsonb,numeric,date);
--           drop table if exists agency.ai_usage, agency.settings, agency.opportunity_lines;
--           alter table agency.opportunities drop column if exists pipeline, drop column if exists service_key,
--             drop column if exists value_cents, drop column if exists value_basis, drop column if exists probability,
--             drop column if exists expected_close, drop column if exists closed_reason;
--           (enum labels added to agency.opp_stage cannot be removed in place; they are harmless if unused;
--            the generated *_fk_idx indexes can be dropped by name: select indexname from pg_indexes
--            where schemaname = 'agency' and indexname like '%\_fk\_idx';)

-- --- Stages: the engine's twelve ---------------------------------------------------------------
alter type agency.opp_stage add value if not exists 'discovered';
alter type agency.opp_stage add value if not exists 'researching';
alter type agency.opp_stage add value if not exists 'outreach_approved';
alter type agency.opp_stage add value if not exists 'responded';
alter type agency.opp_stage add value if not exists 'meeting_scheduled';
alter type agency.opp_stage add value if not exists 'proposal_submitted';
alter type agency.opp_stage add value if not exists 'negotiation';
alter type agency.opp_stage add value if not exists 'closed_won';
alter type agency.opp_stage add value if not exists 'closed_lost';
alter type agency.opp_stage add value if not exists 'nurture';

-- --- Opportunity commercial fields -------------------------------------------------------------
-- All optional: unset means UNKNOWN, never zero.
alter table agency.opportunities
  add column if not exists pipeline      text,
  add column if not exists service_key   text,
  add column if not exists value_cents   bigint,
  add column if not exists value_basis   text,
  add column if not exists probability   numeric(4,3),
  add column if not exists expected_close date,
  add column if not exists closed_reason text;
alter table agency.opportunities
  add constraint agency_opp_pipeline_chk check (pipeline is null or pipeline in
    ('hscs_consulting','hscs_driver_recruitment','herman_legacy_digital')),
  add constraint agency_opp_service_chk check (service_key is null or agency.is_safe_label(service_key, 60)),
  add constraint agency_opp_value_chk check (value_cents is null or (value_cents >= 0 and value_cents <= 10000000000)),
  add constraint agency_opp_basis_chk check (value_basis is null or value_basis in ('manual','lines')),
  add constraint agency_opp_prob_chk check (probability is null or (probability >= 0 and probability <= 1)),
  add constraint agency_opp_reason_chk check (closed_reason is null or length(closed_reason) <= 300);

-- --- Estimate lines ------------------------------------------------------------------------------
create table if not exists agency.opportunity_lines (
  id                     uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id              uuid not null references platform.tenants(id) on delete cascade,
  opportunity_id         uuid not null references agency.opportunities(id) on delete cascade,
  service_key            text not null,
  quantity               integer not null,
  one_time_cents         bigint,
  recurring_monthly_cents bigint,
  recurring_months       integer,
  placement_cents        bigint,
  commission_cents       bigint,
  assumptions            text[] not null,
  evidence               text[] not null default '{}',
  created_at             timestamptz not null default now(),
  constraint agency_line_service check (agency.is_safe_label(service_key, 60)),
  constraint agency_line_qty check (quantity between 1 and 10000),
  constraint agency_line_money check (
    (one_time_cents is null or one_time_cents between 0 and 10000000000) and
    (recurring_monthly_cents is null or recurring_monthly_cents between 0 and 10000000000) and
    (placement_cents is null or placement_cents between 0 and 10000000000) and
    (commission_cents is null or commission_cents between 0 and 10000000000)),
  constraint agency_line_months check (recurring_months is null or
    (recurring_months between 1 and 36 and recurring_monthly_cents is not null)),
  -- Placement and commission are two ways of being paid for the same service: one per line.
  constraint agency_line_one_pay_model check (not (placement_cents is not null and commission_cents is not null)),
  constraint agency_line_assumptions check (cardinality(assumptions) >= 1)
);
-- The same priced line twice would count the same revenue twice.
create unique index if not exists agency_line_no_duplicate on agency.opportunity_lines
  (opportunity_id, service_key, coalesce(one_time_cents, -1), coalesce(recurring_monthly_cents, -1),
   coalesce(placement_cents, -1), coalesce(commission_cents, -1));

-- --- Per-tenant settings (weights are configuration, not code) --------------------------------
create table if not exists agency.settings (
  tenant_id        uuid primary key references platform.tenants(id) on delete cascade,
  scoring          jsonb not null default '{}'::jsonb,
  ai               jsonb not null default '{}'::jsonb,
  daily_send_limit integer not null default 10 check (daily_send_limit between 0 and 1000),
  updated_at       timestamptz not null default now()
);

-- --- AI usage ledger ---------------------------------------------------------------------------------
create table if not exists agency.ai_usage (
  id            uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id     uuid not null references platform.tenants(id) on delete cascade,
  at            timestamptz not null default now(),
  purpose       text not null,
  provider      text not null,
  model         text not null,
  input_tokens  integer not null check (input_tokens >= 0),
  output_tokens integer not null check (output_tokens >= 0),
  cost_cents    integer not null check (cost_cents >= 0),
  fell_back     text,
  -- The engine names purposes like 'outreach:initial_intro', so ':' is allowed here.
  constraint agency_ai_purpose check (purpose ~ '^[A-Za-z0-9 /+._#:-]{1,60}$'),
  constraint agency_ai_provider check (agency.is_safe_label(provider, 60) and agency.is_safe_label(model, 60)),
  constraint agency_ai_reason check (fell_back is null or length(fell_back) <= 200)
);
create index if not exists agency_ai_usage_day on agency.ai_usage (tenant_id, at);

drop trigger if exists opportunity_lines_audit on agency.opportunity_lines;
create trigger opportunity_lines_audit after insert or update or delete on agency.opportunity_lines
  for each row execute function audit.emit();
drop trigger if exists settings_audit on agency.settings;
create trigger settings_audit after insert or update or delete on agency.settings
  for each row execute function audit.emit();

-- --- RLS: forced, select only, writes through functions -------------------------------------
do $$
declare t text;
begin
  foreach t in array array['opportunity_lines','settings','ai_usage']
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

-- --- Write path ------------------------------------------------------------------------------------

-- Replace an opportunity's estimate. Same rules as the engine's setOpportunityLines:
-- <= 20 lines, a line pays by placement OR commission, every line states an assumption, unknown money stays
-- unknown (NULL, never zero), identical lines are refused, a closed opportunity cannot be re-estimated, the
-- probability is 0-1 and the expected close date is not in the past. Returns the estimate in cents, or NULL when
-- no line has any known amount.
create or replace function agency.set_opportunity_lines(
  p_opportunity uuid, p_lines jsonb, p_probability numeric default null, p_expected_close date default null)
returns bigint language plpgsql volatile security definer set search_path = '' as $$
declare
  o agency.opportunities;
  l jsonb;
  v bigint;
begin
  select * into o from agency.opportunities where id = p_opportunity;
  if not found then raise exception 'opportunity % not found', p_opportunity using errcode = 'no_data_found'; end if;
  if not identity.has_permission(o.tenant_id, 'agency.company.manage') then
    raise exception 'insufficient privilege to estimate opportunities' using errcode = 'insufficient_privilege';
  end if;
  if o.stage in ('closed_won','closed_lost','won','lost','disqualified') then
    raise exception 'a closed opportunity''s estimate cannot be changed' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) > 20 then
    raise exception 'lines must be an array of at most 20' using errcode = 'check_violation';
  end if;
  if p_probability is not null and (p_probability < 0 or p_probability > 1) then
    raise exception 'probability must be between 0 and 1' using errcode = 'check_violation';
  end if;
  if p_expected_close is not null and p_expected_close < current_date then
    raise exception 'expected close is in the past' using errcode = 'check_violation';
  end if;

  delete from agency.opportunity_lines where opportunity_id = o.id;
  for l in select * from jsonb_array_elements(p_lines) loop
    insert into agency.opportunity_lines (tenant_id, opportunity_id, service_key, quantity, one_time_cents,
      recurring_monthly_cents, recurring_months, placement_cents, commission_cents, assumptions, evidence)
    values (o.tenant_id, o.id, l->>'service_key', (l->>'quantity')::int,
      (l->>'one_time_cents')::bigint, (l->>'recurring_monthly_cents')::bigint, (l->>'recurring_months')::int,
      (l->>'placement_cents')::bigint, (l->>'commission_cents')::bigint,
      coalesce(array(select jsonb_array_elements_text(l->'assumptions')), '{}'),
      coalesce(array(select jsonb_array_elements_text(l->'evidence')), '{}'));
  end loop;

  select case when bool_or(one_time_cents is not null or recurring_monthly_cents is not null
                           or placement_cents is not null or commission_cents is not null)
    then sum(quantity::bigint * coalesce(one_time_cents, 0)
           + quantity::bigint * coalesce(recurring_monthly_cents, 0) * coalesce(recurring_months, 12)
           + quantity::bigint * coalesce(placement_cents, 0)
           + coalesce(commission_cents, 0)) filter (where one_time_cents is not null
              or recurring_monthly_cents is not null or placement_cents is not null or commission_cents is not null)
    end into v
  from agency.opportunity_lines where opportunity_id = o.id;

  update agency.opportunities
     set value_cents = v, value_basis = 'lines',
         probability = coalesce(p_probability, probability),
         expected_close = coalesce(p_expected_close, expected_close)
   where id = o.id;
  return v;
end; $$;

create or replace function agency.save_settings(p_tenant uuid, p_scoring jsonb, p_ai jsonb, p_daily_send_limit integer)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare k text; w jsonb; total numeric := 0;
begin
  if not identity.has_permission(p_tenant, 'agency.outreach.manage') then
    raise exception 'insufficient privilege to change agency settings' using errcode = 'insufficient_privilege';
  end if;
  w := p_scoring->'weights';
  if w is not null then
    foreach k in array array['need','pain','alignment','profile','revenue','access','geo'] loop
      if (w->>k) is not null then
        if (w->>k)::numeric < 0 then raise exception 'weights must be zero or more' using errcode = 'check_violation'; end if;
        total := total + (w->>k)::numeric;
      end if;
    end loop;
    if total <= 0 then raise exception 'at least one weight must be above zero' using errcode = 'check_violation'; end if;
  end if;
  insert into agency.settings (tenant_id, scoring, ai, daily_send_limit)
  values (p_tenant, coalesce(p_scoring, '{}'), coalesce(p_ai, '{}'), p_daily_send_limit)
  on conflict (tenant_id) do update
    set scoring = excluded.scoring, ai = excluded.ai,
        daily_send_limit = excluded.daily_send_limit, updated_at = now();
end; $$;

create or replace function agency.record_ai_usage(p_tenant uuid, p_purpose text, p_provider text, p_model text,
  p_input integer, p_output integer, p_cost integer, p_fell_back text default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.company.manage') then
    raise exception 'insufficient privilege to record AI usage' using errcode = 'insufficient_privilege';
  end if;
  insert into agency.ai_usage (tenant_id, purpose, provider, model, input_tokens, output_tokens, cost_cents, fell_back)
  values (p_tenant, p_purpose, p_provider, p_model, p_input, p_output, p_cost, p_fell_back)
  returning id into v_id;
  return v_id;
end; $$;

do $$
declare f text;
begin
  foreach f in array array[
    'agency.set_opportunity_lines(uuid,jsonb,numeric,date)',
    'agency.save_settings(uuid,jsonb,jsonb,integer)',
    'agency.record_ai_usage(uuid,text,text,text,integer,integer,integer,text)']
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- --- An index on every foreign key in the agency schema ------------------------------------------
-- The advisor flagged unindexed foreign keys. Declared once here, named <table>_<columns>_fk_idx.
do $$
declare r record; cols text; nm text;
begin
  for r in
    select c.oid as conoid, c.conrelid, c.conkey, cl.relname as tbl
    from pg_constraint c
    join pg_class cl on cl.oid = c.conrelid
    where c.contype = 'f' and cl.relnamespace = 'agency'::regnamespace
  loop
    if not exists (
      select 1 from pg_index i
      where i.indrelid = r.conrelid
        and (i.indkey::int2[])[0:cardinality(r.conkey) - 1] = r.conkey) then
      select string_agg(quote_ident(a.attname), ', ' order by k.ord),
             string_agg(a.attname, '_' order by k.ord)
        into cols, nm
      from unnest(r.conkey) with ordinality k(attnum, ord)
      join pg_attribute a on a.attrelid = r.conrelid and a.attnum = k.attnum;
      execute format('create index if not exists %I on agency.%I (%s)',
        left(r.tbl || '_' || nm, 50) || '_fk_idx', r.tbl, cols);
    end if;
  end loop;
end $$;
