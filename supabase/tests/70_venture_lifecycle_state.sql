\ir _fixtures.sql.inc

-- Coverage for migration 0070: per-tenant lifecycle state with optimistic concurrency, history, access, and the rule
-- that CEO decisions are only added by the CEO and never altered or removed.
-- padmin = platform_admin (may manage, may NOT decide). powner = platform_owner (the CEO-level role).
begin;
select plan(33);
select tests.seed();

create function tests.save(p_version bigint, p_state jsonb) returns bigint language sql as $$
  select vstudio.save_lifecycle_state(tests.uid('tenant_a'), p_version, p_state);
$$;
create function tests.lifecycle() returns jsonb language sql as $$
  select vstudio.load_lifecycle_state(tests.uid('tenant_a'));
$$;
grant execute on function tests.save(bigint, jsonb), tests.lifecycle() to public;

select ok((select count(*) = 2 and bool_and(c.relrowsecurity and c.relforcerowsecurity) from pg_class c
  where c.relnamespace = 'vstudio'::regnamespace and c.relname in ('lifecycle_state','lifecycle_state_history')),
  'forced RLS on both tables');
select ok(not has_table_privilege('authenticated', 'vstudio.lifecycle_state', 'insert, update, delete')
  and not has_table_privilege('authenticated', 'vstudio.lifecycle_state_history', 'insert, update, delete'),
  'signed-in users cannot write the tables directly');
select ok(not has_function_privilege('anon', 'vstudio.save_lifecycle_state(uuid,bigint,jsonb)', 'execute'),
  'anon cannot call save');

-- Saving as someone who may manage but not decide.
select tests.login_as(tests.uid('padmin'));
select is(tests.lifecycle(), '{"version":0,"state":null}'::jsonb, 'nothing saved yet reads as version 0');
select throws_ok($$select tests.save(0, '{"decisions":[{"id":"d1","decision":"approve"}]}')$$,
  '42501', null, 'the first save cannot smuggle in a decision');
select is(tests.save(0, '{"products":[{"id":"secret-product"}],"decisions":[],"jobs":[]}'), 1::bigint,
  'first save is version 1');
select throws_ok($$select tests.save(0, '{}')$$, '40001', null, 'a stale save is refused');
select throws_ok($$select tests.save(1, '[]')$$, '23514', null, 'a non-object is refused');
select throws_ok($$select tests.save(1, '{"decisions":null}')$$, '23514', null, 'decisions must be an array');
select throws_ok($$select tests.save(null, '{}')$$, '23514', null, 'a missing version is refused');

-- The CEO records a decision.
select tests.logout();
select tests.login_as(tests.uid('powner'));
select is(tests.save(1, '{"products":[],"decisions":[{"id":"d1","decision":"defer","note":""}]}'), 2::bigint,
  'the CEO can add a decision');

select tests.logout();
select tests.login_as(tests.uid('padmin'));
select is(tests.save(2, '{"products":[{"id":"p2"}],"decisions":[{"note":"","decision":"defer","id":"d1"}]}'), 3::bigint,
  'a non-CEO can save other changes while decisions are unchanged');
select throws_ok($$select tests.save(3, '{"decisions":[{"id":"d1","decision":"defer","note":""},{"id":"d2","decision":"approve"}]}')$$,
  '42501', null, 'a non-CEO cannot add a decision');
select throws_ok($$select tests.save(3, '{"decisions":[{"id":"d1","decision":"approve","note":""}]}')$$,
  '42501', null, 'a non-CEO cannot alter a decision');
select throws_ok($$select tests.save(3, '{"decisions":[]}')$$, '42501', null, 'a non-CEO cannot remove a decision');
select throws_ok($$select tests.save(3, '{"products":[]}')$$, '42501', null, 'leaving decisions out is a removal');

select tests.logout();
select tests.login_as(tests.uid('powner'));
select throws_ok($$select tests.save(3, '{"decisions":[{"id":"d1","decision":"approve","note":""}]}')$$,
  '23514', null, 'even the CEO cannot alter a decision');
select throws_ok($$select tests.save(3, '{"decisions":[]}')$$, '23514', null, 'even the CEO cannot remove a decision');
select throws_ok($$select tests.save(3, '{"decisions":[{"id":"d0"},{"id":"d1","decision":"defer","note":""}]}')$$,
  '23514', null, 'a decision cannot be inserted before a recorded one');
select throws_ok($$select tests.save(3, '{"decisions":[{"id":"d1","decision":"defer","note":""},{"id":"d1","decision":"approve"}]}')$$,
  '23514', null, 'a new decision cannot reuse an id');
select is(tests.save(3, '{"products":[{"id":"p3"}],"decisions":[{"id":"d1","decision":"defer","note":""},{"id":"d2","decision":"approve"}]}'),
  4::bigint, 'the CEO can append a second decision');

-- Restore brings the old document back but never takes a decision away.
select tests.logout();
select tests.login_as(tests.uid('padmin'));
select is(vstudio.restore_lifecycle_state(tests.uid('tenant_a'), 1), 5::bigint, 'restore makes a new version');
select is(tests.lifecycle()->'state'->'products', '[{"id":"secret-product"}]'::jsonb, 'restored content is the older one');
select is(jsonb_array_length(tests.lifecycle()->'state'->'decisions'), 2, 'decisions recorded since are kept');
select throws_ok($$select vstudio.restore_lifecycle_state(tests.uid('tenant_a'), 99)$$, 'P0002', null,
  'an unknown version cannot be restored');

-- History keeps the last 10 earlier versions.
do $$ begin
  for i in 5..15 loop
    perform tests.save(i, tests.lifecycle()->'state');
  end loop;
end $$;
select is((select array[count(*), min(version), max(version)] from vstudio.lifecycle_state_history
  where tenant_id = tests.uid('tenant_a')), array[10, 6, 15]::bigint[], 'history holds the last 10 earlier versions');

-- Tenant members have no platform permission, so no access at all.
select tests.logout();
select tests.login_as(tests.uid('owner_a'));
select throws_ok($$select tests.lifecycle()$$, '42501', null, 'a tenant owner cannot load');
select throws_ok($$select tests.save(16, '{}')$$, '42501', null, 'a tenant owner cannot save');
select throws_ok($$select vstudio.restore_lifecycle_state(tests.uid('tenant_a'), 6)$$, '42501', null,
  'a tenant owner cannot restore');
select is((select count(*)::int from vstudio.lifecycle_state), 0, 'a tenant owner sees no rows');
select is((select count(*)::int from vstudio.lifecycle_state_history), 0, 'and no history rows');

select tests.logout();
select is((select count(*)::int from audit.security_events
  where action = 'vstudio.lifecycle.save' and tenant_id = tests.uid('tenant_a')), 16, 'each save is audited');
select ok(not exists (select 1 from audit.security_events
  where action = 'vstudio.lifecycle.save' and detail::text like '%secret-product%'), 'the audit holds counts, not data');

select * from finish();
rollback;
