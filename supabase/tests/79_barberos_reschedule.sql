\ir _fixtures.sql.inc

-- ===========================================================================
-- hlbos_0079 -- moving a booking, retrying a booking, clock changes, and who
-- is refused. Synthetic shops only.
-- ===========================================================================
begin;
select plan(28);
select tests.seed();

-- A Monday at least a week out, and the next spring-forward day within a year,
-- both on the shop's own calendar.
create temporary table t_day as
  select ((now() at time zone 'America/New_York')::date + 7
          + ((8 - extract(dow from (now() at time zone 'America/New_York')::date + 7)::int) % 7)) as mon,
         (select min(g::date) from generate_series(
             (now() at time zone 'America/New_York')::date + 2,
             (now() at time zone 'America/New_York')::date + 364, interval '1 day') g
           where ((g::date + 1 + time '12:00') at time zone 'America/New_York')
                 - ((g::date + time '12:00') at time zone 'America/New_York') = interval '23 hours') + 1 as spring;
create temporary table t_id (k text primary key, v uuid);
create temporary table t_svc (v bigint);
grant select on t_day to public;
grant select, insert on t_id, t_svc to public;
create or replace function pg_temp.id(p text) returns uuid language sql stable as $$ select v from t_id where k = p $$;
create or replace function pg_temp.at(p_time time) returns timestamptz language sql stable as $$
  select ((select mon from t_day) + p_time) at time zone 'America/New_York' $$;
grant execute on function pg_temp.id(text), pg_temp.at(time) to public;

select tests.login_as(tests.uid('owner_a'));
select barberos.upsert_shop(tests.uid('tenant_a'), 'Synthetic Cuts', 2);
select barberos.enable_capability(tests.uid('tenant_a'), 'client_crm');
select barberos.enable_capability(tests.uid('tenant_a'), 'booking');
insert into t_svc select barberos.upsert_site_service(tests.uid('tenant_a'), 'Fade', 4000, 30, 1);
insert into t_id select 'marcus', barberos.upsert_barber(tests.uid('tenant_a'), 'Marcus');
insert into t_id select 'dee', barberos.upsert_barber(tests.uid('tenant_a'), 'Dee');
insert into t_id select 'client', barberos.upsert_client(tests.uid('tenant_a'), 'Test Client', '716-555-0100');
insert into t_id select 'other', barberos.upsert_client(tests.uid('tenant_a'), 'Other Client', '716-555-0101');
select barberos.set_barber_hours(pg_temp.id(b), d::smallint, '09:00', '17:00')
  from unnest(array['marcus','dee']) b, generate_series(0, 6) d;
select barberos.save_booking_settings(tests.uid('tenant_a'), 15::smallint, 0, 365::smallint);

insert into t_id select 'a', barberos.book_appointment(tests.uid('tenant_a'), pg_temp.id('client'),
  pg_temp.id('marcus'), (select v from t_svc), pg_temp.at('10:00'));

-- --- retrying a booking ------------------------------------------------------
select is(barberos.book_appointment(tests.uid('tenant_a'), pg_temp.id('client'), pg_temp.id('marcus'),
    (select v from t_svc), pg_temp.at('10:00')), pg_temp.id('a'),
  'the identical booking submitted again is the same appointment');
select is((select count(*)::int from barberos.appointments where tenant_id = tests.uid('tenant_a')), 1,
  'and no second row exists');
select throws_ok(format($$select barberos.book_appointment(%L, %L, %L, %s, %L)$$, tests.uid('tenant_a'),
    pg_temp.id('other'), pg_temp.id('marcus'), (select v from t_svc), pg_temp.at('10:00')),
  '23P01', null, 'somebody else at that time is still refused');

insert into t_id select 'b', barberos.book_appointment(tests.uid('tenant_a'), pg_temp.id('other'),
  pg_temp.id('marcus'), (select v from t_svc), pg_temp.at('11:00'));

-- --- moving ------------------------------------------------------------------
select throws_ok(format($$select barberos.reschedule_appointment(%L, %L)$$, pg_temp.id('a'),
    (select mon from t_day) + time '11:15'), '23P01', null, 'moving onto another booking is refused');
select is((select starts_at from barberos.appointments where id = pg_temp.id('a')), pg_temp.at('10:00'),
  'and the refused move leaves the old time held');
select is(barberos.reschedule_appointment(pg_temp.id('a'), (select mon from t_day) + time '10:15'), true,
  'it can move to a time overlapping only itself');
select is((select starts_at from barberos.appointments where id = pg_temp.id('a')), pg_temp.at('10:15'),
  'the shop-local time is honoured');
select is((select price_cents from barberos.appointments where id = pg_temp.id('a')), 4000,
  'the quoted price is kept');
select is(barberos.reschedule_appointment(pg_temp.id('a'), (select mon from t_day) + time '10:15'), false,
  'asking again changes nothing');
select is(barberos.reschedule_appointment(pg_temp.id('a'), (select mon from t_day) + time '10:15', pg_temp.id('dee')), true,
  'it can move to another barber');
select throws_ok(format($$select barberos.reschedule_appointment(%L, %L)$$, pg_temp.id('a'),
    (select mon from t_day) + time '16:45'), '23514', null, 'past closing is refused');
select throws_ok(format($$select barberos.reschedule_appointment(%L, %L)$$, pg_temp.id('a'),
    now()::timestamp - interval '2 days'), '23514', null, 'the past is refused');

-- --- clock changes -------------------------------------------------------------
select throws_ok(format($$select barberos.reschedule_appointment(%L, %L)$$, pg_temp.id('a'),
    (select spring from t_day) + time '02:30'), '23514',
  'that time does not exist on that day because the clocks change', 'a skipped clock time is refused');
select is(barberos.reschedule_appointment(pg_temp.id('a'), (select spring from t_day) + time '09:00'), true,
  'a move across the clock change is accepted');
select is((select to_char(starts_at at time zone 'UTC', 'HH24:MI') from barberos.appointments where id = pg_temp.id('a')),
  '13:00', '09:00 in New York after springing forward is 13:00 UTC');

-- --- history -------------------------------------------------------------------
select tests.logout();
select is((select count(*)::int from events.outbox where topic = 'barberos.appointment.rescheduled'
    and payload->>'appointment' = pg_temp.id('a')::text), 3, 'every real move is recorded, the no-op is not');

-- --- who is refused ------------------------------------------------------------
select tests.login_as(tests.uid('owner_b'));
select throws_ok(format($$select public.barberos_reschedule(%L, %L)$$, pg_temp.id('b'),
    (select mon from t_day) + time '14:00'), '42501', null, 'another shop''s owner cannot move it');
select throws_ok(format($$select public.barberos_cancel(%L)$$, pg_temp.id('b')), '42501', null,
  'nor cancel it');
select throws_ok(format($$select barberos.book_appointment(%L, %L, %L, %s, %L)$$, tests.uid('tenant_a'),
    pg_temp.id('other'), pg_temp.id('marcus'), (select v from t_svc), pg_temp.at('11:00')),
  '42501', null, 'nor learn an appointment id by replaying its booking');
select tests.logout();

select tests.login_as(tests.uid('owner_a'));
select throws_ok(format($$select public.barberos_reschedule(%L, %L, %L)$$, pg_temp.id('b'),
    (select mon from t_day) + time '14:00', gen_random_uuid()), '23514', null, 'a barber from nowhere is refused');
select is(public.barberos_cancel(pg_temp.id('b'), 'test'), true, 'cancelled');
select throws_ok(format($$select public.barberos_reschedule(%L, %L)$$, pg_temp.id('b'),
    (select mon from t_day) + time '14:00'), '23514', null, 'a cancelled appointment cannot be moved');
select ok(barberos.book_appointment(tests.uid('tenant_a'), pg_temp.id('other'), pg_temp.id('marcus'),
    (select v from t_svc), pg_temp.at('11:00')) <> pg_temp.id('b'),
  'booking again after a cancellation is a new appointment, not the cancelled one');
select is((select status::text from barberos.appointments where id = pg_temp.id('b')), 'cancelled',
  'and the cancelled row is still there');
select tests.logout();
select ok(not has_function_privilege('anon', 'public.barberos_reschedule(uuid, timestamp, uuid)', 'execute'),
  'anon may not move appointments');
select ok((select count(*) from barberos.clients where tenant_id = tests.uid('tenant_a')) = 2,
  'the client records are untouched');
-- --- roles inside the shop -------------------------------------------------------
select tests.login_as(tests.uid('viewer_a'));
select throws_ok(format($$select public.barberos_reschedule(%L, %L)$$, pg_temp.id('a'),
    (select spring from t_day) + time '10:00'), '42501', null, 'a viewer cannot move a booking');
select tests.logout();
select tests.login_as(tests.uid('staff_a'));
select is(public.barberos_reschedule(pg_temp.id('a'), (select spring from t_day) + time '10:00'), true,
  'a staff member can');
select tests.logout();
select * from finish();
rollback;
