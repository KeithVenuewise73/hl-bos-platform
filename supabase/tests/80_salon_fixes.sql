\ir _fixtures.sql.inc

-- ===========================================================================
-- hlbos_0080/0081 -- retried bookings, moving back and forth, shared contacts,
-- clock changes and the public salon API. Synthetic salons only. The
-- two-session version of the retry is scripts/local-test/salon-concurrency.mjs.
-- ===========================================================================
begin;
select plan(29);
select tests.seed();
select tests.login_as(tests.uid('padmin'));
select entitlements.apply_package(tests.uid('tenant_a'), 'salon_complete');

-- A Monday at least a week out, and the next spring-forward and fall-back days,
-- all on the salon's own calendar.
create temporary table t_day as
  with d as (select g::date as day from generate_series(
      (now() at time zone 'America/New_York')::date + 2,
      (now() at time zone 'America/New_York')::date + 370, interval '1 day') g),
  len as (select day, ((day + 1 + time '12:00') at time zone 'America/New_York')
      - ((day + time '12:00') at time zone 'America/New_York') as span from d)
  select ((now() at time zone 'America/New_York')::date + 7
          + ((8 - extract(dow from (now() at time zone 'America/New_York')::date + 7)::int) % 7)) as mon,
         (select min(day) + 1 from len where span = interval '23 hours') as spring,
         (select min(day) + 1 from len where span = interval '25 hours') as fall;
create temporary table t_id (k text primary key, v uuid);
grant select on t_day to public;
grant select, insert on t_id to public;
create or replace function pg_temp.id(p text) returns uuid language sql stable as $$ select v from t_id where k = p $$;
create or replace function pg_temp.at(p_time time) returns timestamptz language sql stable as $$
  select ((select mon from t_day) + p_time) at time zone 'America/New_York' $$;
grant execute on function pg_temp.id(text), pg_temp.at(time) to public;

select tests.login_as(tests.uid('owner_a'));
select public.salon_configure(tests.uid('tenant_a'), 'Synthetic Salon', 'employee', 'America/New_York');
insert into t_id select 'cut', public.salon_add_service(tests.uid('tenant_a'), 'Cut', 30, 4000);
insert into t_id select 'kim', public.salon_add_stylist(tests.uid('tenant_a'), 'Kim', array[pg_temp.id('cut')]);
insert into t_id select 'lee', public.salon_add_stylist(tests.uid('tenant_a'), 'Lee', array[pg_temp.id('cut')]);
select public.salon_set_availability(tests.uid('tenant_a'), pg_temp.id(s),
    (select jsonb_agg(jsonb_build_object('weekday', d, 'start', '00:00', 'end', '23:45')) from generate_series(0, 6) d))
  from unnest(array['kim','lee']) s;

create or replace function pg_temp.book(p_who text, p_time time, p_name text, p_phone text, p_key text default null)
returns uuid language sql as $$
  select public.salon_book(tests.uid('tenant_a'), pg_temp.id('cut'), pg_temp.id(p_who), pg_temp.at(p_time), p_name, null, p_phone, p_key) $$;

-- --- retries -----------------------------------------------------------------
insert into t_id select 'a', pg_temp.book('kim', '10:00', 'Ana Test', '716-555-0100');
select is(pg_temp.book('kim', '10:00', 'Ana Test', '716-555-0100'), pg_temp.id('a'), 'an identical booking without a key is the same appointment');
select is(pg_temp.book('kim', '10:00', ' ana  TEST ', '(716) 555-0100'), pg_temp.id('a'), 'spacing and case do not make it a different booking');
select throws_ok($$ select pg_temp.book('kim', '10:00', 'Bo Test', '716-555-0101') $$, '23P01', 'that stylist is already booked at that time', 'a different customer cannot take the same time');

-- --- shared contact ------------------------------------------------------------
insert into t_id select 'b', pg_temp.book('kim', '11:00', 'Child Test', '716-555-0100');
select tests.logout();
select is((select c.full_name from salon.customers c join salon.appointments a on a.customer_id = c.id where a.id = pg_temp.id('a')),
  'Ana Test', 'a shared phone does not rename the first customer');
select is((select count(*)::int from salon.customers where tenant_id = tests.uid('tenant_a') and phone = '7165550100'), 2,
  'the second person gets their own record');
select isnt((select customer_id from salon.appointments where id = pg_temp.id('a')),
  (select customer_id from salon.appointments where id = pg_temp.id('b')), 'and the two histories stay apart');
select tests.login_as(tests.uid('owner_a'));

-- --- moving back and forth ------------------------------------------------------
insert into t_id select 'm', public.salon_book(tests.uid('tenant_a'), pg_temp.id('cut'), pg_temp.id('lee'), pg_temp.at('09:00'),
  'Mo Test', 'mo@example.test', null, null);
create or replace function pg_temp.move(p_time time) returns boolean language sql as $$
  select public.salon_move(tests.uid('tenant_a'), pg_temp.id('m'), (select mon from t_day) + p_time, null) $$;
create or replace function pg_temp.notices() returns int language sql security definer as $$
  select count(*)::int from comms.messages where tenant_id = tests.uid('tenant_a') and template_key = 'salon_booking_rescheduled' $$;
select is(pg_temp.move('12:00'), true, 'moved');
select is(pg_temp.move('09:00'), true, 'moved back');
select is(pg_temp.move('12:00'), true, 'and moved again');
select is(pg_temp.notices(), 3, 'each real move queues its own notice');
select is(pg_temp.move('12:00'), false, 'asking for the time it already has changes nothing');
select is(pg_temp.notices(), 3, 'and queues nothing');

select throws_ok(format($$ select public.salon_move(%L, %L, %L, %L) $$, tests.uid('tenant_a'), pg_temp.id('m'), (select mon from t_day) + time '10:00', pg_temp.id('kim')),
  '23P01', 'that stylist is already booked at that time', 'moving onto a taken time says so');

-- --- clock changes ---------------------------------------------------------------
select throws_ok(format($$ select public.salon_move(%L, %L, %L, null) $$, tests.uid('tenant_a'), pg_temp.id('m'),
    (select spring from t_day) + time '02:30'), '22023', null, 'a time the clocks skip is refused');
select is(public.salon_move(tests.uid('tenant_a'), pg_temp.id('m'), (select spring from t_day) + time '09:00', null), true, 'moves across spring forward');
select is((select e->>'time' from jsonb_array_elements(public.salon_day(tests.uid('tenant_a'), (select spring from t_day))->'appointments') e), '09:00', 'and reads back as 9:00 on the salon clock');
select is(public.salon_move(tests.uid('tenant_a'), pg_temp.id('m'), (select fall from t_day) + time '09:00', null), true, 'moves across fall back');
select is((select e->>'time' from jsonb_array_elements(public.salon_day(tests.uid('tenant_a'), (select fall from t_day))->'appointments') e), '09:00', 'and still reads back as 9:00');
select public.salon_configure(tests.uid('tenant_a'), 'Synthetic Salon', 'employee', 'Australia/Adelaide');
select is(public.salon_move(tests.uid('tenant_a'), pg_temp.id('m'), (select fall from t_day) + 7 + time '09:00', null), true, 'a half-hour-offset zone books');
select is((select e->>'time' from jsonb_array_elements(public.salon_day(tests.uid('tenant_a'), (select fall from t_day) + 7)->'appointments') e), '09:00', 'and reads back on its own clock');
select public.salon_configure(tests.uid('tenant_a'), 'Synthetic Salon', 'employee', 'America/New_York');

-- --- API: who sees what ------------------------------------------------------------
select is(jsonb_array_length(public.salon_my_salons()), 1, 'the owner sees one salon');
select is((public.salon_my_salons()->0->'can'->>'setup')::boolean, true, 'and may set it up');
select tests.login_as(tests.uid('staff_a'));
select is((public.salon_my_salons()->0->'can'->>'setup')::boolean, false, 'staff may not');
select is(jsonb_array_length(public.salon_day(tests.uid('tenant_a'), (select mon from t_day))->'appointments'), 0, 'unlinked staff see nobody else''s appointments');
select throws_ok(format($$ select public.salon_move(%L, %L, %L, null) $$, tests.uid('tenant_a'), pg_temp.id('a'), (select mon from t_day) + time '15:00'), '42501', null, 'and cannot move them');
select tests.login_as(tests.uid('owner_b'));
select is(jsonb_array_length(public.salon_my_salons()), 0, 'another business sees no salon');
select throws_ok(format($$ select public.salon_day(%L, null) $$, tests.uid('tenant_a')), '42501', null, 'cannot read this book');
select throws_ok(format($$ select public.salon_board(%L) $$, tests.uid('tenant_a')), '42501', null, 'or its staff and services');
select tests.login_as_anon();
select throws_ok(format($$ select public.salon_day(%L, null) $$, tests.uid('tenant_a')), '42501', null, 'anonymous callers are refused');

select * from finish();
rollback;
