\ir _fixtures.sql.inc

-- Agency OS placements and partners (migration 0064): commercial tracking only, no personal data,
-- forward-only lifecycle, retention enforced, commissions from the partner agreement, money-gated reads.
begin;
select plan(10);
select tests.seed();

create temp table t_ids (k text primary key, v uuid);
grant all on t_ids to public;
insert into agency.companies (id, tenant_id, legal_name) values (tests.uid('carrier1'), tests.uid('tenant_a'), 'Acme Freight LLC');

select tests.login_as(tests.uid('owner_a'));
insert into t_ids values ('rule', agency.save_placement_rule(tests.uid('tenant_a'), tests.uid('carrier1'), 'Class A OTR', 150000, 30));
insert into t_ids values ('partner', agency.save_partner(tests.uid('tenant_a'), 'Roadline Recruiting', 'recruiter', 40));
insert into t_ids values ('p1', agency.create_placement(tests.uid('tenant_a'), tests.uid('carrier1'), (select v from t_ids where k='rule'),
  'Class A OTR', 'cand_00a1b2', null, (select v from t_ids where k='partner')));
select tests.logout();

select is((select commission_cents from agency.placements where id=(select v from t_ids where k='p1')), 60000::bigint,
  't_commission: 40% partner commission on a $1,500 fee is $600');
select tests.login_as(tests.uid('owner_a'));
select throws_ok($$select agency.create_placement(tests.uid('tenant_a'), tests.uid('carrier1'), (select v from t_ids where k='rule'), 'Class A OTR', 'Jane Q Driver', null, null)$$,
  '23514', null, 't_no_pii: a name cannot be stored as the candidate reference');
select throws_ok($$select agency.create_placement(tests.uid('tenant_a'), tests.uid('carrier1'), (select v from t_ids where k='rule'), 'Class A OTR', 'cand_00a1b2', null, null)$$,
  '23505', null, 't_dupe: the same candidate reference cannot be placed twice with a carrier');
select tests.logout();

select tests.login_as(tests.uid('owner_a'));
select throws_ok($$select agency.advance_placement((select v from t_ids where k='p1'), 'paid')$$,
  '23514', null, 't_forward_only: cannot jump from pending to paid');
select lives_ok($$select agency.advance_placement((select v from t_ids where k='p1'), 'started')$$, 't_start: placement starts');
select throws_ok($$select agency.advance_placement((select v from t_ids where k='p1'), 'retention_met')$$,
  '23514', null, 't_retention: retention cannot be met before 30 days have passed');
select tests.logout();

-- time-travel the retention date as the fixture owner, then complete the lifecycle
update agency.placements set retention_due_on = current_date - 1 where id = (select v from t_ids where k='p1');
select tests.login_as(tests.uid('owner_a'));
select lives_ok($$select agency.advance_placement((select v from t_ids where k='p1'), 'retention_met')$$, 't_retention_ok: retention met after the period');
select lives_ok($$select agency.advance_placement((select v from t_ids where k='p1'), 'paid')$$, 't_paid: placement is marked paid');
select tests.logout();

select tests.login_as(tests.uid('manager_a'));
select is((select count(*)::int from agency.placements), 0, 't_money_gated: a manager cannot read placements or commissions');
select tests.logout();

select tests.login_as(tests.uid('owner_b'));
select is((select count(*)::int from agency.placements) + (select count(*)::int from agency.partners), 0, 't_isolation: tenant B sees nothing');
select tests.logout();

select * from finish();
rollback;
