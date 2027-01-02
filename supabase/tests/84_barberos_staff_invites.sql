\ir _fixtures.sql.inc

-- ===========================================================================
-- hlbos_0084 -- barbershop staff invitations. Synthetic shops only.
-- ===========================================================================
begin;
select plan(16);
select tests.seed();
insert into auth.users (id, email, email_confirmed_at) values
  (tests.uid('barber'), 'barber@example.test', now());

create temporary table t_tok (k text primary key, v text);
grant select, insert on t_tok to public;
create or replace function pg_temp.tok(p text) returns text language sql stable as $$ select v from t_tok where k = p $$;
grant execute on function pg_temp.tok(text) to public;

select tests.login_as(tests.uid('owner_a'));
select barberos.upsert_shop(tests.uid('tenant_a'), 'Synthetic Cuts', 2);
select tests.logout();
select tests.login_as(tests.uid('owner_b'));
select barberos.upsert_shop(tests.uid('tenant_b'), 'Other Cuts', 1);
select tests.logout();

select tests.login_as(tests.uid('manager_a'));
select throws_ok($$select public.barberos_invite_staff(tests.uid('tenant_a'), 'x@example.test')$$, '42501', null, 'a manager cannot invite from here');
select tests.logout();
select tests.login_as(tests.uid('staff_a'));
select throws_ok($$select public.barberos_invite_staff(tests.uid('tenant_a'), 'x@example.test')$$, '42501', null, 'staff cannot invite');
select throws_ok($$select public.barberos_staff_invitations(tests.uid('tenant_a'))$$, '42501', null, 'staff cannot list invitations');
select tests.logout();
select tests.login_as(tests.uid('owner_b'));
select throws_ok($$select public.barberos_invite_staff(tests.uid('tenant_a'), 'x@example.test')$$, '42501', null, 'another shop''s owner cannot invite into this one');
select tests.logout();
select tests.login_as_anon();
select throws_ok($$select public.barberos_invite_staff(tests.uid('tenant_a'), 'x@example.test')$$, '42501', null, 'signed-out callers cannot invite');
select tests.logout();

select tests.login_as(tests.uid('owner_a'));
select throws_ok($$select public.barberos_invite_staff(tests.uid('tenant_a'), 'nonsense')$$, '22023', null, 'an address is required');
select throws_ok($$select public.barberos_invite_staff(tests.uid('tenant_a'), 'staff-a@example.test')$$, '23505', null, 'a member is not re-invited');
insert into t_tok select 'first', public.barberos_invite_staff(tests.uid('tenant_a'), ' Barber@Example.test ') ->> 'token';
insert into t_tok select 'second', public.barberos_invite_staff(tests.uid('tenant_a'), 'barber@example.test') ->> 'token';
select is(jsonb_array_length(public.barberos_staff_invitations(tests.uid('tenant_a'))), 1, 'asking again replaces the earlier link');
select tests.logout();

select tests.login_as(tests.uid('owner_b'));
select is(public.barberos_revoke_invitation(tests.uid('tenant_b'), (select id from identity.invitations limit 1)), false, 'another shop cannot revoke it');
select tests.logout();

select tests.login_as(tests.uid('barber'));
select throws_ok($$select public.salon_accept_invitation(pg_temp.tok('first'))$$, '22023', null, 'a replaced link does not work');
select lives_ok($$select public.salon_accept_invitation(pg_temp.tok('second'))$$, 'the invited barber accepts');
select is(jsonb_array_length(public.barberos_my_shops()), 1, 'and sees exactly that shop');
select tests.logout();
select is((select string_agg(mr.role_key::text, ',') from identity.memberships m join identity.membership_roles mr on mr.membership_id = m.id
   where m.tenant_id = tests.uid('tenant_a') and m.user_id = tests.uid('barber')), 'staff', 'they join as staff and nothing more');

select tests.login_as(tests.uid('owner_a'));
insert into t_tok select 'third', public.barberos_invite_staff(tests.uid('tenant_a'), 'later@example.test') ->> 'token';
select is(public.barberos_revoke_invitation(tests.uid('tenant_a'),
  (public.barberos_staff_invitations(tests.uid('tenant_a')) -> 0 ->> 'id')::uuid), true, 'the owner withdraws a link');
select is(jsonb_array_length(public.barberos_staff_invitations(tests.uid('tenant_a'))), 0, 'and it is gone from the list');
select tests.logout();
update identity.memberships set status = 'suspended' where tenant_id = tests.uid('tenant_a') and user_id = tests.uid('barber');
select tests.login_as(tests.uid('owner_a'));
select throws_ok($$select public.barberos_invite_staff(tests.uid('tenant_a'), 'barber@example.test')$$, '55000', null, 'a suspended barber cannot be re-invited');
select tests.logout();

select * from finish();
rollback;
