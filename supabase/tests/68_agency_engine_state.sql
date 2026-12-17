\ir _fixtures.sql.inc

-- Coverage for migration 0068: per-tenant engine state with optimistic concurrency, history, isolation and access.
begin;
select plan(16);
select tests.seed();

select ok((select bool_and(c.relrowsecurity and c.relforcerowsecurity) from pg_class c
  where c.relnamespace = 'agency'::regnamespace and c.relname in ('engine_state','engine_state_history')),
  'forced RLS on both tables');

select tests.login_as(tests.uid('manager_a'));
select is(agency.load_state(tests.uid('tenant_a')), '{"version":0,"state":null}'::jsonb, 'nothing saved yet reads as version 0');
select is(agency.save_state(tests.uid('tenant_a'), 0, '{"companies":[{"id":"c1"}],"opportunities":[]}'::jsonb), 1::bigint, 'first save is version 1');
select is((agency.load_state(tests.uid('tenant_a'))->>'version')::int, 1, 'load returns version 1');
select throws_ok($$select agency.save_state(tests.uid('tenant_a'), 0, '{}'::jsonb)$$, '40001', null, 'a stale save is refused');
select is(agency.save_state(tests.uid('tenant_a'), 1, '{"companies":[{"id":"c1"},{"id":"c2"}]}'::jsonb), 2::bigint, 'second save is version 2');
select throws_ok($$select agency.save_state(tests.uid('tenant_a'), 2, '[]'::jsonb)$$, '23514', null, 'a non-object is refused');
select throws_ok($$select agency.save_state(tests.uid('tenant_a'), null, '{}'::jsonb)$$, '23514', null, 'a missing version is refused');
select is(agency.restore_state(tests.uid('tenant_a'), 1), 3::bigint, 'restore makes a new version');
select is(jsonb_array_length(agency.load_state(tests.uid('tenant_a'))->'state'->'companies'), 1, 'restored content is the older one');
select throws_ok($$select agency.restore_state(tests.uid('tenant_a'), 99)$$, 'P0002', null, 'an unknown version cannot be restored');
select tests.logout();
select is((select count(*)::int from audit.security_events where action = 'agency.state.save' and tenant_id = tests.uid('tenant_a')), 3, 'each save is audited');
select ok(not exists (select 1 from audit.security_events where action = 'agency.state.save' and detail::text like '%c1%'), 'the audit holds counts, not data');

select tests.login_as(tests.uid('viewer_a'));
select throws_ok($$select agency.save_state(tests.uid('tenant_a'), 3, '{}'::jsonb)$$, '42501', null, 'a viewer cannot save');
select tests.logout();

select tests.login_as(tests.uid('owner_b'));
select throws_ok($$select agency.load_state(tests.uid('tenant_a'))$$, '42501', null, 'another tenant cannot load');
select is((select count(*)::int from agency.engine_state), 0, 'another tenant sees no rows');
select tests.logout();

select * from finish();
rollback;
