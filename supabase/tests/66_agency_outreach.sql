\ir _fixtures.sql.inc

-- Outreach workflow, import and reporting (migration 0066).
begin;
select plan(24);
select tests.seed();

create temp table t_ids (k text primary key, v uuid);
grant all on t_ids to public;

-- Import: dedupe, inferred-only facts, suppressed contact skipped, bad rows skipped.
select tests.login_as(tests.uid('manager_a'));
create temp table t_imp (r jsonb);
grant all on t_imp to public;
insert into t_imp select agency.import_prospects(tests.uid('tenant_a'), 'chatgpt_discovery', $j$[
  {"legal_name":"Acme Freight LLC","identifiers":[{"kind":"dot_number","value":"1234567"}],"city":"Buffalo","region":"NY",
   "contact":{"full_name":"Pat Owner","role_title":"Owner","email":"Pat@AcmeFreight.example"},
   "facts":[{"area":"fleet","statement":"Runs about 30 trucks","source_url":"https://example.test/a"}]},
  {"legal_name":"ACME FREIGHT","identifiers":[{"kind":"dot_number","value":"1234567"}]},
  {"legal_name":"Blue Salon","identifiers":[{"kind":"domain","value":"bluesalon.example"}],
   "contact":{"email":"hello@bluesalon.example"}},
  {"legal_name":""},
  {"legal_name":"Bad Kind Co","identifiers":[{"kind":"nonsense","value":"x"}]}
]$j$::jsonb);
select tests.logout();
select is((select (r->>'created')::int from t_imp), 2, 't_import_created: two new companies');
select is((select (r->>'matched_existing')::int from t_imp), 1, 't_import_dedupe: the second Acme row matched the first');
select is((select (r->>'skipped')::int from t_imp), 2, 't_import_skipped: the blank and the invalid rows were skipped');
select is((select count(*)::int from agency.companies), 2, 't_import_no_duplicate: exactly two company records');
select is((select count(*)::int from agency.company_facts where kind = 'verified'), 0, 't_import_inferred_only: an imported fact is never verified');
select is((select count(*)::int from agency.company_facts where kind = 'inferred'), 1, 't_import_fact: the fact was kept as an inference');

-- Claims + drafts
select tests.login_as(tests.uid('manager_a'));
select agency.claim_company((select id from agency.companies where legal_name = 'Acme Freight LLC'), 'logistics_consulting');
select tests.logout();
insert into t_ids values ('co', (select id from agency.companies where legal_name = 'Acme Freight LLC'));
insert into t_ids values ('ct', (select id from agency.contacts where email = 'pat@acmefreight.example'));

select tests.login_as(tests.uid('manager_a'));
select throws_ok($$select agency.create_draft(tests.uid('tenant_a'), (select v from t_ids where k='co'), (select v from t_ids where k='ct'), 'logistics_consulting', 'Hello', 'No footer here')$$,
  '23514', null, 't_compliance: a draft without unsubscribe link and postal address is refused');
select throws_ok($$select agency.create_draft(tests.uid('tenant_a'), (select v from t_ids where k='co'), (select v from t_ids where k='ct'), 'driver_recruitment', 'Hello', 'Hi {{unsubscribe_link}} {{postal_address}}')$$,
  '23514', null, 't_claim_required: a division without the claim cannot draft');
insert into t_ids values ('d1', agency.create_draft(tests.uid('tenant_a'), (select v from t_ids where k='co'), (select v from t_ids where k='ct'), 'logistics_consulting', 'Operations assessment', 'Hi Pat {{unsubscribe_link}} {{postal_address}}'));
select throws_ok($$select agency.create_draft(tests.uid('tenant_a'), (select v from t_ids where k='co'), (select v from t_ids where k='ct'), 'logistics_consulting', 'Again', 'Hi {{unsubscribe_link}} {{postal_address}}')$$,
  '23505', null, 't_duplicate: a second draft for the same contact is refused');
select tests.logout();

-- Campaign gate and human approval
select tests.login_as(tests.uid('manager_a'));
insert into t_ids values ('camp', agency.create_campaign(tests.uid('tenant_a'), 'NY carriers', 'logistics_consulting', null, 10));
select tests.logout();
update agency.outreach_drafts set campaign_id = (select v from t_ids where k='camp') where id = (select v from t_ids where k='d1');
select tests.login_as(tests.uid('admin_a'));
select throws_ok($$select agency.decide_draft((select v from t_ids where k='d1'), true)$$, '23514', null, 't_campaign_gate: approval is blocked until the campaign is approved');
select lives_ok($$select agency.approve_campaign((select v from t_ids where k='camp'))$$, 't_campaign_approved: an admin approves the campaign');
select lives_ok($$select agency.decide_draft((select v from t_ids where k='d1'), true)$$, 't_draft_approved: a person approves the draft');
select tests.logout();
select tests.login_as(tests.uid('manager_a'));
select throws_ok($$select agency.approve_campaign((select v from t_ids where k='camp'))$$, '42501', null, 't_manager_cannot_approve: a manager cannot approve a campaign');
select tests.logout();

-- Unsubscribe: suppress, cancel unsent drafts, log, and block new drafts.
select tests.login_as(tests.uid('admin_a'));
select is(agency.record_unsubscribe(tests.uid('tenant_a'), 'PAT@acmefreight.example', 'reply_link'), 1, 't_unsub_cancels: the approved-but-unsent draft was cancelled');
select tests.logout();
select is((select status::text from agency.outreach_drafts where id = (select v from t_ids where k='d1')), 'rejected', 't_unsub_status: draft is rejected');
select is((select count(*)::int from comms.suppression where contact = 'pat@acmefreight.example'), 1, 't_unsub_suppressed: address is on the suppression list');
select tests.login_as(tests.uid('manager_a'));
select throws_ok($$select agency.create_draft(tests.uid('tenant_a'), (select v from t_ids where k='co'), (select v from t_ids where k='ct'), 'logistics_consulting', 'x', 'Hi {{unsubscribe_link}} {{postal_address}}')$$,
  '23514', null, 't_unsub_blocks_new: no new draft for an unsubscribed contact');
select throws_ok($$select agency.schedule_follow_up(tests.uid('tenant_a'), (select v from t_ids where k='co'), current_date + 3, 'check in', (select v from t_ids where k='ct'))$$,
  '23514', null, 't_followup_suppressed: no follow-up scheduled for an unsubscribed contact');
select tests.logout();
select ok((select count(*) from agency.outreach_events where kind in ('draft_created','approved','unsubscribe','campaign_approved')) >= 4, 't_trail: communication events were recorded');
select throws_ok($$delete from agency.outreach_events$$, '42501', null, 't_trail_immutable: the communication trail cannot be deleted');

-- Follow-ups and the action center
select tests.login_as(tests.uid('manager_a'));
select lives_ok($$select agency.schedule_follow_up(tests.uid('tenant_a'), (select v from t_ids where k='co'), current_date, 'call about assessment')$$, 't_followup_scheduled: a follow-up due today');
select ok((select count(*) from agency.daily_actions(tests.uid('tenant_a')) where kind = 'follow_up') = 1, 't_actions: the follow-up appears in the daily action list');
select tests.logout();

-- Revenue summary
select tests.login_as(tests.uid('owner_a'));
select agency.record_revenue(tests.uid('tenant_a'), (select v from t_ids where k='co'), 49500, 'payment', 'INV-100', current_date);
select agency.record_revenue(tests.uid('tenant_a'), (select v from t_ids where k='co'), -9500, 'refund', 'RF-100', current_date);
create temp table t_sum as select * from agency.revenue_summary(tests.uid('tenant_a'));
grant all on t_sum to public;
select tests.logout();
select is((select cents from t_sum where metric = 'collected_cents'), 40000::bigint, 't_collected: collected revenue is net of refunds');
select tests.login_as(tests.uid('staff_a'));
select throws_ok($$select * from agency.revenue_summary(tests.uid('tenant_a'))$$, '42501', null, 't_summary_gated: staff cannot read the revenue summary');
select tests.logout();

select * from finish();
rollback;
