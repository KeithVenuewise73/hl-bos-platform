\ir _fixtures.sql.inc

-- Coverage for migration 0067: structured opportunity estimates, settings, AI usage, stage labels and foreign-key
-- indexes. The estimate rules here mirror packages/agency-os (parity is also checked by scripts/parity).
begin;
select plan(27);
select tests.seed();
select tests.login_as(tests.uid('owner_a'));
select agency.seed_launch_catalog(tests.uid('tenant_a'));
select tests.logout();
select tests.login_as(tests.uid('owner_b'));
select agency.seed_launch_catalog(tests.uid('tenant_b'));
select tests.logout();

create temp table t_ids (k text primary key, v uuid);
grant all on t_ids to public;
select tests.login_as(tests.uid('manager_a'));
insert into t_ids values ('ca', agency.upsert_company(tests.uid('tenant_a'), 'Lines Co', '[{"kind":"dot_number","value":"7770001"}]'::jsonb));
select tests.logout();
select tests.login_as(tests.uid('owner_b'));
insert into t_ids values ('cb', agency.upsert_company(tests.uid('tenant_b'), 'Other Tenant Co', '[{"kind":"dot_number","value":"7770002"}]'::jsonb));
select tests.logout();
insert into t_ids values ('oa', (select gen_random_uuid()));
insert into t_ids values ('ob', (select gen_random_uuid()));
insert into agency.opportunities (id, tenant_id, company_id, offering_id, stage)
  values ((select v from t_ids where k='oa'), tests.uid('tenant_a'), (select v from t_ids where k='ca'),
          (select id from agency.offerings where tenant_id = tests.uid('tenant_a') and key = 'hscs_assessment'), 'discovered');
insert into agency.opportunities (id, tenant_id, company_id, offering_id, stage)
  values ((select v from t_ids where k='ob'), tests.uid('tenant_b'), (select v from t_ids where k='cb'),
          (select id from agency.offerings where tenant_id = tests.uid('tenant_b') and key = 'hscs_assessment'), 'discovered');

-- Schema shape
select ok((select count(*) = 12 from pg_enum e join pg_type t on t.oid = e.enumtypid
  where t.typname = 'opp_stage' and e.enumlabel in ('discovered','researching','qualified','outreach_approved','contacted',
    'responded','meeting_scheduled','proposal_submitted','negotiation','closed_won','closed_lost','nurture')),
  't_stages: all twelve engine stages exist');
select ok((select bool_and(c.relrowsecurity and c.relforcerowsecurity) from pg_class c
  where c.relnamespace = 'agency'::regnamespace and c.relname in ('opportunity_lines','settings','ai_usage')),
  't_rls: new tables have forced row level security');
select is((select count(*)::int from pg_constraint c join pg_class cl on cl.oid = c.conrelid
  where c.contype = 'f' and cl.relnamespace = 'agency'::regnamespace
    and not exists (select 1 from pg_index i where i.indrelid = c.conrelid
      and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] = c.conkey)), 0,
  't_fk_idx: every foreign key in the agency schema is indexed');

-- Estimates: rules
select tests.login_as(tests.uid('manager_a'));
select is(agency.set_opportunity_lines((select v from t_ids where k='oa'),
  '[{"service_key":"hscs_assessment","quantity":2,"one_time_cents":100000,"recurring_monthly_cents":10000,"recurring_months":12,"assumptions":["two sites"]},
    {"service_key":"driver_recruitment","quantity":3,"placement_cents":150000,"assumptions":["three hires"]},
    {"service_key":"digital_automation","quantity":1,"commission_cents":50000,"assumptions":["partner rate"]}]'::jsonb,
  0.4, current_date + 30), 940000::bigint,
  't_value: one-time, recurring (monthly x months), placement and commission are each counted once');
select is((select value_basis from agency.opportunities where id = (select v from t_ids where k='oa')), 'lines', 't_basis: value comes from lines');
select is((select probability from agency.opportunities where id = (select v from t_ids where k='oa')), 0.4::numeric, 't_prob: probability stored');
select is(agency.set_opportunity_lines((select v from t_ids where k='oa'),
  '[{"service_key":"hscs_assessment","quantity":1,"assumptions":["no figure yet"]}]'::jsonb), null::bigint,
  't_unknown: a line with no amounts leaves the value unknown, not zero');
select is((select value_cents from agency.opportunities where id = (select v from t_ids where k='oa')), null::bigint, 't_unknown_stored: value is NULL');

select throws_ok($$select agency.set_opportunity_lines((select v from t_ids where k='oa'),
  '[{"service_key":"x","quantity":1,"placement_cents":1,"commission_cents":1,"assumptions":["a"]}]'::jsonb)$$,
  '23514', null, 't_one_model: placement and commission on one line is refused');
select throws_ok($$select agency.set_opportunity_lines((select v from t_ids where k='oa'),
  '[{"service_key":"x","quantity":0,"one_time_cents":1,"assumptions":["a"]}]'::jsonb)$$, '23514', null, 't_qty: quantity below 1 refused');
select throws_ok($$select agency.set_opportunity_lines((select v from t_ids where k='oa'),
  '[{"service_key":"x","quantity":1,"one_time_cents":-5,"assumptions":["a"]}]'::jsonb)$$, '23514', null, 't_neg: negative money refused');
select throws_ok($$select agency.set_opportunity_lines((select v from t_ids where k='oa'),
  '[{"service_key":"x","quantity":1,"one_time_cents":5,"assumptions":[]}]'::jsonb)$$, '23514', null, 't_assume: an estimate with no assumption refused');
select throws_ok($$select agency.set_opportunity_lines((select v from t_ids where k='oa'),
  '[{"service_key":"x","quantity":1,"recurring_months":6,"one_time_cents":5,"assumptions":["a"]}]'::jsonb)$$, '23514', null, 't_months: months without a monthly amount refused');
select throws_ok($$select agency.set_opportunity_lines((select v from t_ids where k='oa'),
  '[{"service_key":"x","quantity":1,"one_time_cents":5,"assumptions":["a"]},{"service_key":"x","quantity":1,"one_time_cents":5,"assumptions":["b"]}]'::jsonb)$$,
  '23505', null, 't_dup: identical lines would count twice and are refused');
select throws_ok($$select agency.set_opportunity_lines((select v from t_ids where k='oa'), '[]'::jsonb, 2)$$, '23514', null, 't_prob_range: probability above 1 refused');
select throws_ok($$select agency.set_opportunity_lines((select v from t_ids where k='oa'), '[]'::jsonb, null, current_date - 1)$$, '23514', null, 't_close_past: a past close date refused');
select tests.logout();

-- Permissions and isolation
select tests.login_as(tests.uid('viewer_a'));
select throws_ok($$select agency.set_opportunity_lines((select v from t_ids where k='oa'), '[]'::jsonb)$$, '42501', null, 't_viewer: a viewer cannot estimate');
select is((select count(*)::int from agency.opportunity_lines), 1, 't_viewer_read: a viewer can read the estimate lines of their own tenant');
select tests.logout();
select tests.login_as(tests.uid('manager_a'));
select throws_ok($$select agency.set_opportunity_lines((select v from t_ids where k='ob'), '[]'::jsonb)$$, '42501', null, 't_cross_write: cannot estimate another tenant''s opportunity');
select throws_ok($$insert into agency.opportunity_lines (tenant_id, opportunity_id, service_key, quantity, assumptions)
  values (tests.uid('tenant_a'), (select v from t_ids where k='oa'), 'x', 1, '{a}')$$, '42501', null, 't_direct: direct writes are not granted');
select tests.logout();

-- Closed opportunities are frozen
update agency.opportunities set stage = 'closed_won' where id = (select v from t_ids where k='oa');
select tests.login_as(tests.uid('manager_a'));
select throws_ok($$select agency.set_opportunity_lines((select v from t_ids where k='oa'), '[]'::jsonb)$$, '23514', null, 't_closed: a closed opportunity cannot be re-estimated');
select tests.logout();

-- Settings and AI usage
select tests.login_as(tests.uid('admin_a'));
select lives_ok($$select agency.save_settings(tests.uid('tenant_a'), '{"weights":{"need":20,"pain":25,"alignment":15,"profile":15,"revenue":10,"access":10,"geo":5}}'::jsonb, '{"enabled":false}'::jsonb, 5)$$,
  't_settings: an admin saves weights as configuration');
select throws_ok($$select agency.save_settings(tests.uid('tenant_a'), '{"weights":{"need":-1}}'::jsonb, '{}'::jsonb, 5)$$, '23514', null, 't_settings_neg: negative weight refused');
select throws_ok($$select agency.save_settings(tests.uid('tenant_a'), '{"weights":{"need":0,"pain":0}}'::jsonb, '{}'::jsonb, 5)$$, '23514', null, 't_settings_zero: all-zero weights refused');
select tests.logout();
select tests.login_as(tests.uid('manager_a'));
select throws_ok($$select agency.save_settings(tests.uid('tenant_a'), '{}'::jsonb, '{}'::jsonb, 5)$$, '42501', null, 't_settings_role: a manager cannot change settings');
select lives_ok($$select agency.record_ai_usage(tests.uid('tenant_a'), 'outreach:initial_intro', 'anthropic', 'model-x', 1000, 300, 2, null)$$, 't_ai_usage: usage is recorded');
select tests.logout();
select is((select count(*)::int from agency.ai_usage where tenant_id = tests.uid('tenant_b')), 0, 't_ai_isolation: nothing leaks to the other tenant');

select * from finish();
rollback;
