-- ===========================================================================
-- Agency OS driver-placement commissions and partners (doc 77, migration 0064).
--
-- Tracks the COMMERCIAL side of a placement only: carrier, driver classification,
-- fee, milestones, retention and commission. It holds NO candidate personal data.
-- candidate_ref is an opaque token (letters, digits, - and _; no spaces or @),
-- enforced by a CHECK so a name or email cannot be stored in it. The meaning of
-- the token lives only in the Driver Recruitment system.
--
-- rollback:
--   DROP TABLE IF EXISTS agency.placements, agency.partner_agreements, agency.partners, agency.placement_rules CASCADE;
--   DROP FUNCTION IF EXISTS agency.create_placement(uuid,uuid,uuid,text,text,date,uuid);
--   DROP FUNCTION IF EXISTS agency.advance_placement(uuid,agency.placement_status);
--   DROP TYPE IF EXISTS agency.placement_status;
--   DELETE FROM identity.role_permissions WHERE permission_key = 'agency.placement.manage';
--   DELETE FROM identity.permissions WHERE key = 'agency.placement.manage';
-- ===========================================================================

do $$ begin
  create type agency.placement_status as enum ('pending','started','retention_met','failed','paid','cancelled');
exception when duplicate_object then null; end $$;

create table if not exists agency.partners (
  id         uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id  uuid not null references platform.tenants(id) on delete cascade,
  name       text not null check (length(btrim(name)) > 0),
  kind       text not null check (kind in ('recruiter','referral')),
  created_at timestamptz not null default now(),
  constraint agency_partner_unique unique (tenant_id, name)
);
create table if not exists agency.partner_agreements (
  id                 uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id          uuid not null references platform.tenants(id) on delete cascade,
  partner_id         uuid not null references agency.partners(id) on delete cascade,
  commission_percent numeric(5,2) not null check (commission_percent between 0 and 100),
  terms_ref          text,
  active_from        date not null default current_date,
  active_to          date,
  constraint agency_partner_dates check (active_to is null or active_to >= active_from)
);

create table if not exists agency.placement_rules (
  id                 uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id          uuid not null references platform.tenants(id) on delete cascade,
  carrier_company_id uuid not null references agency.companies(id) on delete cascade,
  classification     text not null check (length(btrim(classification)) > 0),     -- e.g. "Class A OTR"
  fee_cents          bigint not null check (fee_cents >= 0),
  retention_days     integer not null default 0 check (retention_days >= 0),
  agreement_ref      text,
  active             boolean not null default true,
  created_at         timestamptz not null default now()
);

create table if not exists agency.placements (
  id                 uuid primary key default pg_catalog.gen_random_uuid(),
  tenant_id          uuid not null references platform.tenants(id) on delete cascade,
  carrier_company_id uuid not null references agency.companies(id) on delete restrict,
  rule_id            uuid references agency.placement_rules(id) on delete set null,
  partner_id         uuid references agency.partners(id) on delete set null,
  classification     text not null,
  candidate_ref      text not null check (candidate_ref ~ '^[A-Za-z0-9_-]{6,64}$'),
  status             agency.placement_status not null default 'pending',
  start_date         date,
  retention_due_on   date,
  retention_met_on   date,
  fee_cents          bigint not null check (fee_cents >= 0),
  commission_cents   bigint not null default 0 check (commission_cents >= 0),
  paid_on            date,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint agency_placement_unique_ref unique (tenant_id, carrier_company_id, candidate_ref),
  constraint agency_placement_paid_needs_date check ((status = 'paid') = (paid_on is not null))
);
create trigger placements_set_updated_at before update on agency.placements
  for each row execute function platform.set_updated_at();

create trigger partners_audit    after insert or update or delete on agency.partners          for each row execute function audit.emit();
create trigger agreements_audit  after insert or update or delete on agency.partner_agreements for each row execute function audit.emit();
create trigger rules_audit       after insert or update or delete on agency.placement_rules   for each row execute function audit.emit();
create trigger placements_audit  after insert or update or delete on agency.placements        for each row execute function audit.emit();

-- Commission and fee data is money: gated by the revenue read permission.
do $$
declare t text;
begin
  foreach t in array array['partners','partner_agreements','placement_rules','placements'] loop
    execute format('alter table agency.%I enable row level security', t);
    execute format('alter table agency.%I force row level security', t);
    execute format('drop policy if exists %I on agency.%I', t || '_select', t);
    execute format($p$create policy %I on agency.%I for select to authenticated
      using (identity.has_permission(tenant_id, 'agency.revenue.read') or identity.is_platform_admin())$p$, t || '_select', t);
    execute format('grant select on agency.%I to authenticated', t);
  end loop;
end $$;

create or replace function agency.create_placement(
  p_tenant uuid, p_carrier uuid, p_rule uuid, p_classification text, p_candidate_ref text,
  p_start_date date default null, p_partner uuid default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_rule agency.placement_rules; v_fee bigint; v_comm bigint := 0; v_pct numeric; v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.placement.manage') then
    raise exception 'insufficient privilege to manage placements' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from agency.companies where id = p_carrier and tenant_id = p_tenant) then
    raise exception 'carrier not found in this tenant' using errcode = 'no_data_found';
  end if;
  select * into v_rule from agency.placement_rules
    where id = p_rule and tenant_id = p_tenant and carrier_company_id = p_carrier and active;
  if not found then
    raise exception 'no active placement rule for this carrier' using errcode = 'no_data_found';
  end if;
  v_fee := v_rule.fee_cents;
  if p_partner is not null then
    select commission_percent into v_pct from agency.partner_agreements
      where partner_id = p_partner and tenant_id = p_tenant
        and active_from <= current_date and (active_to is null or active_to >= current_date)
      order by active_from desc limit 1;
    if not found then
      raise exception 'partner has no active agreement' using errcode = 'check_violation';
    end if;
    v_comm := round(v_fee * v_pct / 100);
  end if;
  insert into agency.placements (tenant_id, carrier_company_id, rule_id, partner_id, classification,
    candidate_ref, start_date, retention_due_on, fee_cents, commission_cents)
  values (p_tenant, p_carrier, p_rule, p_partner, p_classification, p_candidate_ref, p_start_date,
    case when p_start_date is not null then p_start_date + v_rule.retention_days end, v_fee, v_comm)
  returning id into v_id;
  return v_id;
end; $$;

-- Forward-only lifecycle: pending -> started -> retention_met -> paid. 'failed' and 'cancelled' are terminal.
create or replace function agency.advance_placement(p_placement uuid, p_to agency.placement_status)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare p agency.placements;
begin
  select * into p from agency.placements where id = p_placement;
  if not found then raise exception 'placement not found' using errcode = 'no_data_found'; end if;
  if not identity.has_permission(p.tenant_id, 'agency.placement.manage') then
    raise exception 'insufficient privilege to manage placements' using errcode = 'insufficient_privilege';
  end if;
  if not ((p.status = 'pending'       and p_to in ('started','cancelled'))
       or (p.status = 'started'       and p_to in ('retention_met','failed','cancelled'))
       or (p.status = 'retention_met' and p_to in ('paid','cancelled'))) then
    raise exception 'cannot move a placement from % to %', p.status, p_to using errcode = 'check_violation';
  end if;
  if p_to = 'retention_met' and (p.retention_due_on is null or current_date < p.retention_due_on) then
    raise exception 'retention period has not elapsed (due %)', p.retention_due_on using errcode = 'check_violation';
  end if;
  update agency.placements set status = p_to,
    start_date       = case when p_to = 'started' then coalesce(start_date, current_date) else start_date end,
    retention_due_on = case when p_to = 'started'
      then coalesce(start_date, current_date) + coalesce((select r.retention_days from agency.placement_rules r where r.id = p.rule_id), 0)
      else retention_due_on end,
    retention_met_on = case when p_to = 'retention_met' then current_date else retention_met_on end,
    paid_on          = case when p_to = 'paid' then current_date else paid_on end
  where id = p_placement;
end; $$;

create or replace function agency.save_placement_rule(
  p_tenant uuid, p_carrier uuid, p_classification text, p_fee_cents bigint,
  p_retention_days integer default 0, p_agreement_ref text default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.placement.manage') then
    raise exception 'insufficient privilege to manage placements' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from agency.companies where id = p_carrier and tenant_id = p_tenant) then
    raise exception 'carrier not found in this tenant' using errcode = 'no_data_found';
  end if;
  insert into agency.placement_rules (tenant_id, carrier_company_id, classification, fee_cents, retention_days, agreement_ref)
  values (p_tenant, p_carrier, p_classification, p_fee_cents, p_retention_days, p_agreement_ref) returning id into v_id;
  return v_id;
end; $$;

create or replace function agency.save_partner(
  p_tenant uuid, p_name text, p_kind text, p_commission_percent numeric, p_terms_ref text default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.placement.manage') then
    raise exception 'insufficient privilege to manage placements' using errcode = 'insufficient_privilege';
  end if;
  insert into agency.partners (tenant_id, name, kind) values (p_tenant, p_name, p_kind)
  on conflict (tenant_id, name) do update set kind = excluded.kind returning id into v_id;
  insert into agency.partner_agreements (tenant_id, partner_id, commission_percent, terms_ref)
  values (p_tenant, v_id, p_commission_percent, p_terms_ref);
  return v_id;
end; $$;

do $$
declare f text;
begin
  foreach f in array array[
    'agency.save_placement_rule(uuid,uuid,text,bigint,integer,text)',
    'agency.save_partner(uuid,text,text,numeric,text)',
    'agency.create_placement(uuid,uuid,uuid,text,text,date,uuid)',
    'agency.advance_placement(uuid,agency.placement_status)']
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

insert into identity.permissions (key, description, scope) values
  ('agency.placement.manage', 'Create placements and move them through milestones.', 'tenant')
on conflict (key) do nothing;
insert into identity.role_permissions (role_key, permission_key) values
  ('tenant_owner','agency.placement.manage'),('tenant_admin','agency.placement.manage')
on conflict do nothing;
