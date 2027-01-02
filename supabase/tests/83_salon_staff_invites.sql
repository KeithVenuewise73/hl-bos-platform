\ir _fixtures.sql.inc

-- ===========================================================================
-- hlbos_0083 -- staff invitations, and who may read a customer's history.
-- Synthetic salons only.
-- ===========================================================================
begin;
select plan(31);
select tests.seed();
insert into auth.users (id, email, email_confirmed_at) values
  (tests.uid('stylist2_a'), 'stylist2-a@example.test', now()),
  (tests.uid('newbie'), 'newbie@example.test', now()),
  (tests.uid('unproven'), 'unproven@example.test', null);
insert into identity.memberships (id, tenant_id, user_id, status) values
  (tests.uid('m_stylist2_a'), tests.uid('tenant_a'), tests.uid('stylist2_a'), 'active');
insert into identity.membership_roles (membership_id, role_key) values (tests.uid('m_stylist2_a'), 'staff');

select tests.login_as(tests.uid('padmin'));
select entitlements.apply_package(tests.uid('tenant_a'), 'salon_complete');
select entitlements.apply_package(tests.uid('tenant_b'), 'salon_complete');
select tests.logout();

create temporary table t_id (k text primary key, v text);
grant select, insert, update on t_id to public;
create or replace function pg_temp.id(p text) returns uuid language sql stable as $$ select v::uuid from t_id where k = p $$;
create or replace function pg_temp.txt(p text) returns text language sql stable as $$ select v from t_id where k = p $$;
create temporary table t_day as select ((now() at time zone 'America/New_York')::date + 7) as day;
grant select on t_day to public;
create or replace function pg_temp.at(p_time time) returns timestamptz language sql stable as $$
  select ((select day from t_day) + p_time) at time zone 'America/New_York' $$;
grant execute on function pg_temp.id(text), pg_temp.txt(text), pg_temp.at(time) to public;
insert into t_id
  select case m.user_id when tests.uid('staff_a') then 'm_kim' else 'm_lee' end, m.id::text
    from identity.memberships m
   where m.tenant_id = tests.uid('tenant_a') and m.user_id in (tests.uid('staff_a'), tests.uid('stylist2_a'));

select tests.login_as(tests.uid('owner_a'));
select public.salon_configure(tests.uid('tenant_a'), 'Synthetic Salon', 'employee', 'America/New_York');
insert into t_id select 'cut', public.salon_add_service(tests.uid('tenant_a'), 'Cut', 30, 4000)::text;
insert into t_id select 'kim', public.salon_add_stylist(tests.uid('tenant_a'), 'Kim', array[pg_temp.id('cut')])::text;
insert into t_id select 'lee', public.salon_add_stylist(tests.uid('tenant_a'), 'Lee', array[pg_temp.id('cut')])::text;
select public.salon_set_availability(tests.uid('tenant_a'), pg_temp.id(s),
    (select jsonb_agg(jsonb_build_object('weekday', d, 'start', '08:00', 'end', '18:00')) from generate_series(0, 6) d))
  from unnest(array['kim','lee']) s;
-- one customer served by both stylists, one served only by Lee
select public.salon_book(tests.uid('tenant_a'), pg_temp.id('cut'), pg_temp.id('kim'), pg_temp.at('10:00'), 'Both Client', null, '716-555-0100');
select public.salon_book(tests.uid('tenant_a'), pg_temp.id('cut'), pg_temp.id('lee'), pg_temp.at('11:00'), 'Both Client', null, '716-555-0100');
select public.salon_book(tests.uid('tenant_a'), pg_temp.id('cut'), pg_temp.id('lee'), pg_temp.at('12:00'), 'Lee Only', null, '716-555-0101');
select tests.logout();
insert into t_id select case full_name when 'Both Client' then 'c_both' else 'c_lee' end, id::text
  from salon.customers where tenant_id = tests.uid('tenant_a');

create or replace function pg_temp.visits(p_customer text) returns integer language sql as $$
  select jsonb_array_length(salon.customer_history(tests.uid('tenant_a'), pg_temp.id(p_customer)) -> 'visits') $$;
grant execute on function pg_temp.visits(text) to public;

-- --- customer history -----------------------------------------------------
select tests.login_as(tests.uid('staff_a'));
select throws_ok($$select pg_temp.visits('c_both')$$, 'P0002', null, 'unlinked staff see no customer history');
select tests.logout();
select tests.login_as(tests.uid('owner_a'));
select public.salon_link_stylist_login(tests.uid('tenant_a'), pg_temp.id('kim'), pg_temp.id('m_kim'));
select is(pg_temp.visits('c_both'), 2, 'the owner sees every visit');
select tests.logout();
select tests.login_as(tests.uid('admin_a'));
select is(pg_temp.visits('c_both'), 2, 'an admin sees every visit');
select tests.logout();
select tests.login_as(tests.uid('manager_a'));
select is(pg_temp.visits('c_lee'), 1, 'a manager sees any customer');
select tests.logout();
select tests.login_as(tests.uid('staff_a'));
select is(pg_temp.visits('c_both'), 1, 'a linked stylist in an employee salon sees only their own visits');
select throws_ok($$select pg_temp.visits('c_lee')$$, 'P0002', null, 'and not a colleague''s customer');
select tests.logout();
select tests.login_as(tests.uid('owner_b'));
select throws_ok($$select pg_temp.visits('c_both')$$, '42501', null, 'another salon''s owner is refused');
select throws_ok($$select salon.customer_history(tests.uid('tenant_b'), pg_temp.id('c_both'))$$, 'P0002', null, 'and cannot reach it through their own salon');
select tests.logout();
update identity.memberships set status = 'suspended' where tenant_id = tests.uid('tenant_a') and user_id = tests.uid('staff_a');
select tests.login_as(tests.uid('staff_a'));
select throws_ok($$select pg_temp.visits('c_both')$$, '42501', null, 'suspended staff see nothing');
select tests.logout();
update identity.memberships set status = 'active' where tenant_id = tests.uid('tenant_a') and user_id = tests.uid('staff_a');

-- --- invitations ------------------------------------------------------------
select tests.login_as(tests.uid('manager_a'));
select throws_ok($$select public.salon_invite_staff(tests.uid('tenant_a'), 'x@example.test')$$, '42501', null, 'a manager cannot invite from here');
select tests.logout();
select tests.login_as(tests.uid('staff_a'));
select throws_ok($$select public.salon_invite_staff(tests.uid('tenant_a'), 'x@example.test')$$, '42501', null, 'staff cannot invite');
select throws_ok($$select public.salon_staff_invitations(tests.uid('tenant_a'))$$, '42501', null, 'staff cannot list invitations');
select tests.logout();
select tests.login_as(tests.uid('owner_b'));
select throws_ok($$select public.salon_invite_staff(tests.uid('tenant_a'), 'x@example.test')$$, '42501', null, 'another salon''s owner cannot invite into this one');
select tests.logout();

select tests.login_as(tests.uid('owner_a'));
select throws_ok($$select public.salon_invite_staff(tests.uid('tenant_a'), 'nonsense')$$, '22023', null, 'an address is required');
select throws_ok($$select public.salon_invite_staff(tests.uid('tenant_a'), 'staff-a@example.test')$$, '23505', null, 'a member is not re-invited');
insert into t_id select 'first', public.salon_invite_staff(tests.uid('tenant_a'), ' Newbie@Example.test ') ->> 'token';
insert into t_id select 'second', public.salon_invite_staff(tests.uid('tenant_a'), 'newbie@example.test') ->> 'token';
select is(jsonb_array_length(public.salon_staff_invitations(tests.uid('tenant_a'))), 1, 'asking again replaces the earlier link');
select tests.logout();
select ok(not exists (select 1 from identity.invitations i where position(split_part(pg_temp.txt('second'), '.', 2) in to_jsonb(i)::text) > 0), 'the secret half is not stored');

select tests.login_as(tests.uid('owner_b'));
select throws_ok($$select public.salon_accept_invitation(pg_temp.txt('second'))$$, '22023', null, 'the wrong account cannot use the link');
select is(public.salon_revoke_invitation(tests.uid('tenant_b'), (select id from identity.invitations limit 1)), false, 'another salon cannot revoke it');
select tests.logout();
select tests.login_as(tests.uid('newbie'));
select throws_ok($$select public.salon_accept_invitation(pg_temp.txt('first'))$$, '22023', null, 'a replaced link does not work');
select lives_ok($$select public.salon_accept_invitation(pg_temp.txt('second'))$$, 'the invited person accepts');
select throws_ok($$select public.salon_accept_invitation(pg_temp.txt('second'))$$, '22023', null, 'only once');
select tests.logout();
select is((select string_agg(mr.role_key::text, ',') from identity.memberships m join identity.membership_roles mr on mr.membership_id = m.id
   where m.tenant_id = tests.uid('tenant_a') and m.user_id = tests.uid('newbie')), 'staff', 'they join as staff and nothing more');
select is((select count(*)::int from identity.memberships where tenant_id = tests.uid('tenant_b') and user_id = tests.uid('newbie')), 0, 'and only in that salon');

select tests.login_as(tests.uid('owner_a'));
insert into t_id select 'unc', public.salon_invite_staff(tests.uid('tenant_a'), 'unproven@example.test') ->> 'token';
select tests.logout();
select tests.login_as(tests.uid('unproven'));
select throws_ok($$select public.salon_accept_invitation(pg_temp.txt('unc'))$$, '42501', null, 'an unproven address cannot accept');
select tests.logout();

select tests.login_as(tests.uid('owner_a'));
select is(public.salon_revoke_invitation(tests.uid('tenant_a'),
  (public.salon_staff_invitations(tests.uid('tenant_a')) -> 0 ->> 'id')::uuid), true, 'the owner withdraws a link');
select is(jsonb_array_length(public.salon_staff_invitations(tests.uid('tenant_a'))), 0, 'and it is gone from the list');
select tests.logout();

-- a pending link must not undo a suspension
insert into identity.invitations (tenant_id, email, role_key, token_selector, token_verifier_hash, expires_at)
values (tests.uid('tenant_a'), 'newbie@example.test', 'staff', 'held',
  encode(extensions.digest('secret', 'sha256'), 'hex'), now() + interval '1 day');
update identity.memberships set status = 'suspended' where tenant_id = tests.uid('tenant_a') and user_id = tests.uid('newbie');
select is((select status::text from identity.invitations where token_selector = 'held'), 'revoked', 'suspension revokes pending invitations');
select tests.login_as(tests.uid('newbie'));
select throws_ok($$select public.salon_accept_invitation('held.secret')$$, '22023', null, 'so the old link cannot lift it');
select tests.logout();
select tests.login_as(tests.uid('owner_a'));
select throws_ok($$select public.salon_invite_staff(tests.uid('tenant_a'), 'newbie@example.test')$$, '55000', null, 'and a new invitation is refused');
select tests.logout();

select tests.login_as_anon();
select throws_ok($$select public.salon_accept_invitation('held.secret')$$, '42501', null, 'signed-out callers cannot accept');
select tests.logout();

select * from finish();
rollback;
