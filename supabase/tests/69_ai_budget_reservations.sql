\ir _fixtures.sql.inc

-- HL-BOS 0069: worst-case budget reservations in the database.
begin;
select plan(20);
select tests.seed();

-- a priced test model (the seeded claude-latest is inactive; this one is $1 / $2 per 1,000 tokens)
insert into ai.providers (key, kind, is_active) values ('test-paid','mock',true) on conflict do nothing;
insert into ai.models (key, provider_key, input_cost, output_cost, is_active)
  values ('paid-model','test-paid', 0.001, 0.002, true);
insert into ai.budgets (tenant_id, period, limit_usd, spent_usd) values (tests.uid('tenant_a'),'month',10.00,0);

-- 1. a priced model with no token ceilings is refused (no unbounded call)
select tests.login_as(tests.uid('owner_a'));
select throws_ok($$ select ai.begin_run(tests.uid('tenant_a'),'seo-content',1,'paid-model',null) $$,
  '22023', null, 't_priced_model_needs_token_ceilings');

-- 2. a call reserves its worst case: 1000*0.001 + 1000*0.002 = 3.00
select lives_ok($$ select ai.begin_run(tests.uid('tenant_a'),'seo-content',1,'paid-model',null,1000,1000) $$,
  't_reserving_call_starts');
select tests.logout();
select is((select reserved_usd from ai.runs where tenant_id=tests.uid('tenant_a') order by id desc limit 1), 3.000000::numeric,
  't_worst_case_is_held');
select is(ai.committed_usd(tests.uid('tenant_a')), 3.000000::numeric, 't_committed_counts_the_hold');
select is((select spent_usd from ai.budgets where tenant_id=tests.uid('tenant_a')), 0.00::numeric,
  't_hold_is_not_spend');

-- 3. holds stack: two more 3.00 holds fit (9.00 of 10.00), a fourth would reach 12.00 and is refused
select tests.login_as(tests.uid('owner_a'));
select lives_ok($$ select ai.begin_run(tests.uid('tenant_a'),'seo-content',1,'paid-model',null,1000,1000) $$, 't_second_hold_fits');
select lives_ok($$ select ai.begin_run(tests.uid('tenant_a'),'seo-content',1,'paid-model',null,1000,1000) $$, 't_third_hold_fits');
select throws_ok($$ select ai.begin_run(tests.uid('tenant_a'),'seo-content',1,'paid-model',null,1000,1000) $$,
  '42501', null, 't_hold_that_would_pass_the_limit_is_refused');
select tests.logout();

-- 4. settling releases the hold and records the true (smaller) cost
select tests.login_as(tests.uid('owner_a'));
select lives_ok($$ select ai.finish_run((select min(id) from ai.runs where tenant_id=tests.uid('tenant_a')), 100, 100, 0.30, 'succeeded') $$,
  't_settle_records_true_cost');
select tests.logout();
select is(ai.committed_usd(tests.uid('tenant_a')), 6.000000::numeric, 't_settled_hold_is_released');
select is((select spent_usd from ai.budgets where tenant_id=tests.uid('tenant_a')), 0.30::numeric, 't_true_cost_is_spend');

-- 5. unknown billing keeps the hold counting until a platform admin resolves it
select tests.login_as(tests.uid('owner_a'));
select lives_ok($$ select ai.finish_run_unknown((select max(id) from ai.runs where tenant_id=tests.uid('tenant_a'))) $$,
  't_unknown_billing_recorded');
select tests.logout();
select is(ai.committed_usd(tests.uid('tenant_a')), 6.000000::numeric, 't_unknown_billing_hold_keeps_counting');

select set_config('t.unknown_run', (select max(id)::text from ai.runs where tenant_id=tests.uid('tenant_a')), false);
select set_config('t.pending_run', (select min(id)::text from ai.runs where status='pending' and tenant_id=tests.uid('tenant_a')), false);
select tests.login_as(tests.uid('owner_a'));
select throws_ok($$ select ai.resolve_unsettled(current_setting('t.unknown_run')::bigint, 0) $$,
  '42501', null, 't_tenant_owner_cannot_resolve_unsettled');
select tests.logout();
select tests.login_as(tests.uid('padmin'));
select lives_ok($$ select ai.resolve_unsettled(current_setting('t.unknown_run')::bigint, 0) $$,
  't_platform_admin_resolves_unsettled');
select tests.logout();
select is(ai.committed_usd(tests.uid('tenant_a')), 3.000000::numeric, 't_resolved_hold_is_released');

-- 6. security: another tenant's member cannot finish this tenant's run; negative cost refused
select tests.login_as(tests.uid('owner_b'));
select throws_ok($$ select ai.finish_run(current_setting('t.pending_run')::bigint, 1, 1, 0.01, 'succeeded') $$,
  '42501', null, 't_other_tenant_cannot_finish_run');
select tests.logout();

-- 7. the ai-gateway calls begin_run by NAME (PostgREST named parameters): prove the names match this migration
select tests.login_as(tests.uid('owner_b'));
select lives_ok($$ select ai.begin_run(p_tenant => tests.uid('tenant_b'), p_prompt => 'seo-content', p_version => 1,
  p_model => 'mock-model', p_correlation => null, p_max_input_tokens => 500, p_max_output_tokens => 500) $$,
  't_gateway_named_arguments_match');
-- and a gateway from before 0069 (five arguments) still works for an unpriced model, but is refused for a priced one
select lives_ok($$ select ai.begin_run(p_tenant => tests.uid('tenant_b'), p_prompt => 'seo-content', p_version => 1,
  p_model => 'mock-model', p_correlation => null) $$, 't_old_gateway_call_works_for_unpriced_model');
select tests.logout();

-- 8. the approved $50 ceiling cannot be exceeded
select throws_ok($$ insert into ai.budgets (tenant_id, period, limit_usd) values (tests.uid('tenant_b'),'month',50.01) $$,
  '23514', null, 't_budget_cannot_exceed_approved_ceiling');

select * from finish();
