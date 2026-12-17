-- ===========================================================================
-- Agency OS privacy hardening (migration 0065).
--
-- Finding: Postgres reports "Failing row contains (...)" in the error DETAIL when a
-- CHECK constraint rejects a row. That detail is written to the database logs. If a
-- person's name were ever submitted as a candidate reference, the CHECK would reject
-- it but the NAME WOULD STILL APPEAR IN THE LOGS. The rejected value must therefore
-- be refused BEFORE any insert, with an error that does not repeat it.
--
-- Also: audit.emit() stores the full before/after row of every audited table in the
-- append-only audit log. That is correct for business data, so candidate_ref and every
-- free-text field on placement tables are restricted to short, non-identifying formats.
--
-- Candidate references must now be machine tokens: 'cand_' + 6-64 lowercase hex characters.
-- A person's name, email or phone number cannot satisfy that format.
--
-- rollback:
--   ALTER TABLE agency.placements DROP CONSTRAINT IF EXISTS agency_placement_ref_token;
--   ALTER TABLE agency.placements DROP CONSTRAINT IF EXISTS agency_placement_class_format;
--   ALTER TABLE agency.placement_rules DROP CONSTRAINT IF EXISTS agency_rule_class_format;
--   ALTER TABLE agency.placement_rules DROP CONSTRAINT IF EXISTS agency_rule_ref_format;
--   ALTER TABLE agency.partner_agreements DROP CONSTRAINT IF EXISTS agency_agreement_ref_format;
--   (re-create agency.create_placement from migration 0064 to restore the previous check)
-- ===========================================================================

create or replace function agency.is_opaque_ref(p_ref text) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select p_ref ~ '^cand_[0-9a-f]{6,64}$';
$$;
create or replace function agency.is_safe_label(p_text text, p_max integer default 60) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select p_text is not null and length(p_text) between 1 and p_max and p_text ~ '^[A-Za-z0-9 /+._#-]+$';
$$;
revoke all on function agency.is_opaque_ref(text), agency.is_safe_label(text, integer) from public, anon;
grant execute on function agency.is_opaque_ref(text), agency.is_safe_label(text, integer) to authenticated;

alter table agency.placements drop constraint if exists placements_candidate_ref_check;
alter table agency.placements add constraint agency_placement_ref_token check (agency.is_opaque_ref(candidate_ref));
alter table agency.placements add constraint agency_placement_class_format check (agency.is_safe_label(classification, 60));
alter table agency.placement_rules add constraint agency_rule_class_format check (agency.is_safe_label(classification, 60));
alter table agency.placement_rules add constraint agency_rule_ref_format check (agreement_ref is null or agency.is_safe_label(agreement_ref, 80));
alter table agency.partner_agreements add constraint agency_agreement_ref_format check (terms_ref is null or agency.is_safe_label(terms_ref, 80));

create or replace function agency.create_placement(
  p_tenant uuid, p_carrier uuid, p_rule uuid, p_classification text, p_candidate_ref text,
  p_start_date date default null, p_partner uuid default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_rule agency.placement_rules; v_fee bigint; v_comm bigint := 0; v_pct numeric; v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.placement.manage') then
    raise exception 'insufficient privilege to manage placements' using errcode = 'insufficient_privilege';
  end if;
  -- Validate BEFORE any insert, and never echo the offending value (see header).
  if not agency.is_opaque_ref(p_candidate_ref) then
    raise exception 'candidate reference must be an opaque token (cand_ plus hex); personal data is not accepted here'
      using errcode = 'check_violation';
  end if;
  if not agency.is_safe_label(p_classification, 60) then
    raise exception 'classification must be a short label of letters, digits and basic punctuation'
      using errcode = 'check_violation';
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

create or replace function agency.save_placement_rule(
  p_tenant uuid, p_carrier uuid, p_classification text, p_fee_cents bigint,
  p_retention_days integer default 0, p_agreement_ref text default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not identity.has_permission(p_tenant, 'agency.placement.manage') then
    raise exception 'insufficient privilege to manage placements' using errcode = 'insufficient_privilege';
  end if;
  if not agency.is_safe_label(p_classification, 60) or (p_agreement_ref is not null and not agency.is_safe_label(p_agreement_ref, 80)) then
    raise exception 'classification and agreement reference must be short labels of letters, digits and basic punctuation'
      using errcode = 'check_violation';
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
  if p_terms_ref is not null and not agency.is_safe_label(p_terms_ref, 80) then
    raise exception 'terms reference must be a short label of letters, digits and basic punctuation' using errcode = 'check_violation';
  end if;
  insert into agency.partners (tenant_id, name, kind) values (p_tenant, p_name, p_kind)
  on conflict (tenant_id, name) do update set kind = excluded.kind returning id into v_id;
  insert into agency.partner_agreements (tenant_id, partner_id, commission_percent, terms_ref)
  values (p_tenant, v_id, p_commission_percent, p_terms_ref);
  return v_id;
end; $$;
