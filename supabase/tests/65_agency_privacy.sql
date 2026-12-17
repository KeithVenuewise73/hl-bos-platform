\ir _fixtures.sql.inc

-- Candidate references must not be able to carry personal information (migration 0065):
-- only machine tokens are accepted, a rejected value is never repeated in the error, and
-- no personal value reaches the audit log.
begin;
select plan(9);
select tests.seed();

insert into agency.companies (id, tenant_id, legal_name) values (tests.uid('carrier_p'), tests.uid('tenant_a'), 'Acme Freight LLC');
select tests.login_as(tests.uid('owner_a'));
create temp table t_ids (k text primary key, v uuid);
grant all on t_ids to public;
insert into t_ids values ('rule', agency.save_placement_rule(tests.uid('tenant_a'), tests.uid('carrier_p'), 'Class A OTR', 150000, 0));

select throws_ok($$select agency.create_placement(tests.uid('tenant_a'), tests.uid('carrier_p'), (select v from t_ids where k='rule'), 'Class A OTR', 'Jane Q Driver')$$,
  '23514', null, 't_name_refused: a name is not accepted as a candidate reference');
select throws_ok($$select agency.create_placement(tests.uid('tenant_a'), tests.uid('carrier_p'), (select v from t_ids where k='rule'), 'Class A OTR', 'jane.driver@example.com')$$,
  '23514', null, 't_email_refused: an email address is not accepted');
select throws_ok($$select agency.create_placement(tests.uid('tenant_a'), tests.uid('carrier_p'), (select v from t_ids where k='rule'), 'Class A OTR', 'JohnSmith1980')$$,
  '23514', null, 't_name_without_spaces_refused: a name with no spaces still fails the token format');
select throws_ok($$select agency.create_placement(tests.uid('tenant_a'), tests.uid('carrier_p'), (select v from t_ids where k='rule'), 'Jane Driver jane@example.com', 'cand_00a1b2')$$,
  '23514', null, 't_classification_refused: an email inside the classification is refused');

-- The error text must not repeat what was submitted (it would otherwise reach the logs).
do $$
declare v_msg text;
begin
  begin
    perform agency.create_placement(tests.uid('tenant_a'), tests.uid('carrier_p'), (select v from t_ids where k='rule'), 'Class A OTR', 'Jane Q Driver 555-0100');
  exception when others then v_msg := sqlerrm;
  end;
  insert into t_ids values ('echo_ok', case when v_msg is not null and v_msg not ilike '%Jane%' and v_msg not like '%555%' then tests.uid('yes') else tests.uid('no') end);
end $$;
select is((select v from t_ids where k='echo_ok'), tests.uid('yes'), 't_no_echo: the rejection message does not repeat the submitted value');
select lives_ok($$select agency.create_placement(tests.uid('tenant_a'), tests.uid('carrier_p'), (select v from t_ids where k='rule'), 'Class A OTR', 'cand_00a1b2')$$,
  't_token_accepted: a machine token is accepted');
select tests.logout();

select is((select count(*)::int from audit.events where (before::text || after::text) ~* 'jane|555|@example'), 0,
  't_audit_clean: no rejected personal value appears in the audit log');
select is((select count(*)::int from audit.events where resource_type = 'agency.placements' and after->>'candidate_ref' = 'cand_00a1b2'), 1,
  't_audit_token_only: the audit log holds the opaque token and nothing else identifying');
select is((select count(*)::int from agency.placements where agency.is_opaque_ref(candidate_ref) is not true), 0,
  't_all_tokens: every stored reference satisfies the token format');

select * from finish();
rollback;
