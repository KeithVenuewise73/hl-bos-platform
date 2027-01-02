\ir _fixtures.sql.inc

-- ===========================================================================
-- hlbos_0082 -- linking a stylist to a staff login, and what that login then
-- sees. Synthetic salons only.
-- ===========================================================================
begin;
select plan(33);
select tests.seed();
insert into auth.users (id, email, email_confirmed_at) values
  (tests.uid('stylist2_a'), 'stylist2-a@example.test', now());
insert into identity.memberships (id, tenant_id, user_id, status) values
  (tests.uid('m_stylist2_a'), tests.uid('tenant_a'), tests.uid('stylist2_a'), 'active');
insert into identity.membership_roles (membership_id, role_key) values (tests.uid('m_stylist2_a'), 'staff');

select tests.login_as(tests.uid('padmin'));
select entitlements.apply_package(tests.uid('tenant_a'), 'salon_complete');
select entitlements.apply_package(tests.uid('tenant_b'), 'salon_complete');
select tests.logout();

create temporary table t_id (k text primary key, v uuid);
grant select, insert on t_id to public;
create or replace function pg_temp.id(p text) returns uuid language sql stable as $$ select v from t_id where k = p $$;
create temporary table t_day as select ((now() at time zone 'America/New_York')::date + 7) as day;
grant select on t_day to public;
create or replace function pg_temp.at(p_time time) returns timestamptz language sql stable as $$
  select ((select day from t_day) + p_time) at time zone 'America/New_York' $$;
grant execute on function pg_temp.id(text), pg_temp.at(time) to public;
insert into t_id
  select case m.user_id when tests.uid('staff_a') then 'm_staff' else 'm_owner_b' end, m.id
    from identity.memberships m
   where (m.tenant_id = tests.uid('tenant_a') and m.user_id = tests.uid('staff_a'))
      or (m.tenant_id = tests.uid('tenant_b') and m.user_id = tests.uid('owner_b'));
insert into t_id select 'm_manager', m.id from identity.memberships m
  where m.tenant_id = tests.uid('tenant_a') and m.user_id = tests.uid('manager_a');

select tests.login_as(tests.uid('owner_a'));
select public.salon_configure(tests.uid('tenant_a'), 'Synthetic Salon', 'employee', 'America/New_York');
insert into t_id select 'cut', public.salon_add_service(tests.uid('tenant_a'), 'Cut', 30, 4000);
insert into t_id select 'kim', public.salon_add_stylist(tests.uid('tenant_a'), 'Kim', array[pg_temp.id('cut')]);
insert into t_id select 'lee', public.salon_add_stylist(tests.uid('tenant_a'), 'Lee', array[pg_temp.id('cut')]);
select public.salon_set_availability(tests.uid('tenant_a'), pg_temp.id(s),
    (select jsonb_agg(jsonb_build_object('weekday', d, 'start', '08:00', 'end', '18:00')) from generate_series(0, 6) d))
  from unnest(array['kim','lee']) s;
insert into t_id select 'a_kim', public.salon_book(tests.uid('tenant_a'), pg_temp.id('cut'), pg_temp.id('kim'), pg_temp.at('10:00'), 'Kim Client', null, '716-555-0100');
insert into t_id select 'a_lee', public.salon_book(tests.uid('tenant_a'), pg_temp.id('cut'), pg_temp.id('lee'), pg_temp.at('11:00'), 'Lee Client', null, '716-555-0101');

create or replace function pg_temp.link(p_stylist text, p_membership text) returns boolean language sql as $$
  select public.salon_link_stylist_login(tests.uid('tenant_a'), pg_temp.id(p_stylist), pg_temp.id(p_membership)) $$;
create or replace function pg_temp.seen() returns text language sql as $$
  select coalesce(string_agg(e->>'customer', ',' order by e->>'time'), '')
    from jsonb_array_elements(public.salon_day(tests.uid('tenant_a'), (select day from t_day))->'appointments') e $$;

-- --- who may link ------------------------------------------------------------
select tests.login_as(tests.uid('staff_a'));
select throws_ok($$ select pg_temp.link('kim', 'm_staff') $$, '42501', null, 'staff cannot link themselves');
select throws_ok($$ select public.salon_staff_logins(tests.uid('tenant_a')) $$, '42501', null, 'or list the logins');
select tests.login_as(tests.uid('manager_a'));
select throws_ok($$ select pg_temp.link('kim', 'm_staff') $$, '42501', null, 'a manager cannot link');
select throws_ok($$ select salon.add_stylist(tests.uid('tenant_a'), 'Sly', tests.uid('staff_a')) $$, '42501', null, 'nor by adding a stylist with a login');
select tests.login_as(tests.uid('owner_b'));
select throws_ok($$ select pg_temp.link('kim', 'm_owner_b') $$, '42501', null, 'another business cannot link here');
select throws_ok(format($$ select public.salon_link_stylist_login(%L, %L, %L) $$, tests.uid('tenant_b'), pg_temp.id('kim'), pg_temp.id('m_owner_b')),
  'P0002', null, 'nor reach this stylist through its own salon');
select tests.login_as_anon();
select throws_ok($$ select pg_temp.link('kim', 'm_staff') $$, '42501', null, 'anonymous callers are refused');

select tests.login_as(tests.uid('owner_a'));
select throws_ok($$ select pg_temp.link('kim', 'm_owner_b') $$, '23503', null, 'a login from another business cannot be chosen');
select is((select count(*)::int from jsonb_array_elements(public.salon_staff_logins(tests.uid('tenant_a'))) e
  where e->>'email' = 'owner-b@example.test'), 0, 'and is not offered');

-- --- link ----------------------------------------------------------------------
select is(pg_temp.link('kim', 'm_staff'), true, 'the owner links a staff member');
select is(pg_temp.link('kim', 'm_staff'), false, 'asking again changes nothing');
select throws_ok($$ select pg_temp.link('lee', 'm_staff') $$, '23505', null, 'one login cannot serve two stylists');
select throws_ok($$ select pg_temp.link('kim', 'm_manager') $$, '55000', null, 'a link is not silently reassigned');
select is((select e->>'stylistId' from jsonb_array_elements(public.salon_staff_logins(tests.uid('tenant_a'))) e
  where e->>'email' = 'staff-a@example.test'), pg_temp.id('kim')::text, 'the list shows who is linked');

-- --- what the login sees -----------------------------------------------------------
select tests.login_as(tests.uid('staff_a'));
select is(pg_temp.seen(), 'Kim Client', 'a linked stylist sees only their own appointments');
select throws_ok(format($$ select public.salon_cancel(%L, %L, null) $$, tests.uid('tenant_a'), pg_temp.id('a_lee')), '42501', null, 'cannot cancel a colleague''s');
select throws_ok(format($$ select public.salon_complete(%L, %L) $$, tests.uid('tenant_a'), pg_temp.id('a_lee')), '42501', null, 'or complete it');
select throws_ok(format($$ select public.salon_move(%L, %L, %L, %L) $$, tests.uid('tenant_a'), pg_temp.id('a_lee'), (select day from t_day) + time '15:00', pg_temp.id('kim')),
  '42501', null, 'or take it over');
select throws_ok(format($$ select public.salon_move(%L, %L, %L, %L) $$, tests.uid('tenant_a'), pg_temp.id('a_kim'), (select day from t_day) + time '15:00', pg_temp.id('lee')),
  '42501', null, 'or hand their own to a colleague');
select is(public.salon_move(tests.uid('tenant_a'), pg_temp.id('a_kim'), (select day from t_day) + time '12:00', null), true, 'but moves their own');

-- --- unlink and move the login -------------------------------------------------------
select throws_ok(format($$ select public.salon_unlink_stylist_login(%L, %L) $$, tests.uid('tenant_a'), pg_temp.id('kim')), '42501', null, 'staff cannot unlink');
select tests.login_as(tests.uid('manager_a'));
select throws_ok(format($$ select public.salon_unlink_stylist_login(%L, %L) $$, tests.uid('tenant_a'), pg_temp.id('kim')), '42501', null, 'nor can a manager');
select tests.login_as(tests.uid('owner_a'));
select is(public.salon_unlink_stylist_login(tests.uid('tenant_a'), pg_temp.id('kim')), true, 'the owner unlinks');
select is(public.salon_unlink_stylist_login(tests.uid('tenant_a'), pg_temp.id('kim')), false, 'twice changes nothing');
select tests.login_as(tests.uid('staff_a'));
select is(pg_temp.seen(), '', 'an unlinked login sees nothing');
select tests.login_as(tests.uid('owner_a'));
select is(pg_temp.link('lee', 'm_staff'), true, 'then it can be linked elsewhere');
select tests.login_as(tests.uid('staff_a'));
select is(pg_temp.seen(), 'Lee Client', 'and sees that calendar only');

-- --- history -----------------------------------------------------------------------
select tests.logout();
select is((select count(*)::int from salon.appointments where tenant_id = tests.uid('tenant_a')), 2, 'no appointment was removed');
select is((select stylist_id from salon.appointments where id = pg_temp.id('a_kim')), pg_temp.id('kim'), 'or reassigned');
select ok((select count(*) from audit.events where tenant_id = tests.uid('tenant_a') and resource_id = pg_temp.id('kim')::text) >= 3,
  'adding, linking and unlinking are on the record');

-- --- a membership that ends ----------------------------------------------------------
update identity.memberships set status = 'suspended' where id = pg_temp.id('m_staff');
select tests.login_as(tests.uid('staff_a'));
select throws_ok($$ select pg_temp.seen() $$, '42501', null, 'a suspended member sees nothing');
select tests.login_as(tests.uid('owner_a'));
select throws_ok($$ select pg_temp.link('kim', 'm_staff') $$, '23503', null, 'and cannot be linked');
select is((select (e->>'eligible')::boolean from jsonb_array_elements(public.salon_staff_logins(tests.uid('tenant_a'))) e
  where e->>'stylistId' = pg_temp.id('lee')::text), false, 'the old link stays visible so it can be removed');

select * from finish();
rollback;
