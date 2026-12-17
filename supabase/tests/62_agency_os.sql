\ir _fixtures.sql.inc

-- Coverage for HLG Agency OS core (migration 0062): one company per business,
-- one contacting division at a time, human-only approval that cannot send,
-- immutable revenue, role boundaries and tenant isolation.
begin;
select plan(17);
select tests.seed();

-- Dedupe: two imports sharing a DOT number resolve to ONE company.
select tests.login_as(tests.uid('manager_a'));
create temp table t_ids (k text primary key, v uuid);
grant all on t_ids to public;
insert into t_ids values ('c1', agency.upsert_company(tests.uid('tenant_a'), 'Acme Freight LLC',
  '[{"kind":"dot_number","value":"1234567"},{"kind":"domain","value":"acmefreight.example"}]'::jsonb));
insert into t_ids values ('c2', agency.upsert_company(tests.uid('tenant_a'), 'ACME FREIGHT',
  '[{"kind":"dot_number","value":"1234567"},{"kind":"phone","value":"7165550100"}]'::jsonb));
select is((select v from t_ids where k='c2'), (select v from t_ids where k='c1'),
  't_dedupe: same DOT number returns the same company');
select tests.logout();
select is((select count(*)::int from agency.companies), 1, 't_dedupe: exactly one company row');
select is((select count(*)::int from agency.company_identifiers), 3, 't_dedupe: new identifier attached to the survivor');

-- Facts: "verified" must carry a source and a date.
select throws_ok($$insert into agency.company_facts (tenant_id, company_id, area, statement, kind)
  values (tests.uid('tenant_a'), (select v from t_ids where k='c1'), 'website', 'Has a website', 'verified')$$,
  '23514', null, 't_fact_proof: a verified fact without source/date is rejected');
select lives_ok($$insert into agency.company_facts (tenant_id, company_id, area, statement, kind)
  values (tests.uid('tenant_a'), (select v from t_ids where k='c1'), 'website', 'Likely no online booking', 'inferred')$$,
  't_fact_inferred: an inference needs no proof but is labelled inferred');

-- Claims: one division at a time.
select tests.login_as(tests.uid('manager_a'));
select lives_ok($$select agency.claim_company((select v from t_ids where k='c1'), 'web')$$, 't_claim: web division claims the company');
select throws_ok($$select agency.claim_company((select v from t_ids where k='c1'), 'driver_recruitment')$$,
  '23505', null, 't_claim_conflict: a second division is refused');
select tests.logout();

-- Drafts: approval needs the approve permission, the claim, and no suppression.
insert into agency.contacts (id, tenant_id, company_id, full_name, email)
  values (tests.uid('ct1'), tests.uid('tenant_a'), (select v from t_ids where k='c1'), 'Pat Owner', 'pat@acmefreight.example');
insert into agency.outreach_drafts (id, tenant_id, company_id, contact_id, division, subject, body)
  values (tests.uid('d1'), tests.uid('tenant_a'), (select v from t_ids where k='c1'), tests.uid('ct1'), 'web', 'Hello', 'Body');
insert into agency.contacts (id, tenant_id, company_id, full_name, email)
  values (tests.uid('ct2'), tests.uid('tenant_a'), (select v from t_ids where k='c1'), 'Sam Dispatcher', 'sam@acmefreight.example');
insert into agency.outreach_drafts (id, tenant_id, company_id, contact_id, division, subject, body)
  values (tests.uid('d2'), tests.uid('tenant_a'), (select v from t_ids where k='c1'), tests.uid('ct2'), 'driver_recruitment', 'Hi', 'Body');

select tests.login_as(tests.uid('manager_a'));
select throws_ok($$select agency.decide_draft(tests.uid('d1'), true)$$, '42501', null,
  't_approve_role: a manager cannot approve outreach');
select tests.logout();

select tests.login_as(tests.uid('admin_a'));
select throws_ok($$select agency.decide_draft(tests.uid('d2'), true)$$, '23514', null,
  't_approve_claim: a draft from a division that holds no claim is refused');
select lives_ok($$select agency.decide_draft(tests.uid('d1'), true)$$, 't_approve_ok: admin approves the claimed division draft');
select tests.logout();
select is((select status::text from agency.outreach_drafts where id = tests.uid('d1')), 'approved', 't_approve_recorded: draft is approved');
select is((select count(*)::int from comms.messages), 0, 't_no_send: approving created no message and sent nothing');

-- Suppression blocks approval.
insert into agency.outreach_drafts (id, tenant_id, company_id, contact_id, division, subject, body)
  values (tests.uid('d3'), tests.uid('tenant_a'), (select v from t_ids where k='c1'), tests.uid('ct1'), 'web', 'Again', 'Body');
insert into comms.suppression (tenant_id, channel, contact, reason)
  values (tests.uid('tenant_a'), 'email', 'pat@acmefreight.example', 'opt_out');
select tests.login_as(tests.uid('admin_a'));
select throws_ok($$select agency.decide_draft(tests.uid('d3'), true)$$, '23514', null, 't_suppressed: a suppressed contact cannot be approved');
select tests.logout();

-- Revenue: needs permission, is immutable, and duplicate references are refused.
select tests.login_as(tests.uid('admin_a'));
select throws_ok($$select agency.record_revenue(tests.uid('tenant_a'), (select v from t_ids where k='c1'), 50000, 'payment', 'INV-1', current_date)$$,
  '42501', null, 't_revenue_role: admin cannot record revenue (owner only)');
select tests.logout();
select tests.login_as(tests.uid('owner_a'));
select lives_ok($$select agency.record_revenue(tests.uid('tenant_a'), (select v from t_ids where k='c1'), 50000, 'payment', 'INV-1', current_date)$$,
  't_revenue_ok: owner records collected revenue');
select tests.logout();
select throws_ok($$update agency.revenue_events set amount_cents = 1$$, '42501', null, 't_revenue_immutable: revenue cannot be edited');

-- Isolation: another tenant's owner sees nothing.
select tests.login_as(tests.uid('owner_b'));
select is((select count(*)::int from agency.companies) + (select count(*)::int from agency.revenue_events), 0,
  't_isolation: tenant B sees none of tenant A''s companies or revenue');
select tests.logout();

select * from finish();
rollback;
