-- 0063 isolation checks. Run after 0062 + 0063 + prc_isolation.sql's data is NOT assumed: self-contained.
create temp table _r(name text, ok boolean); grant all on _r to public;
create or replace function pg_temp.expect(n text, ok boolean) returns void language plpgsql as $$ begin insert into _r values (n, ok); if not ok then raise warning 'FAIL: %', n; end if; end $$;
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', coalesce(u::text,''), false); end $$;
create or replace function pg_temp.throws(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
\set k '22222222-0000-4000-8000-000000000001'
\set m '22222222-0000-4000-8000-000000000002'
insert into prc.workspaces (id,name,slug,profile_kind) values ('cccccccc-0000-4000-8000-00000000000c','K2','k2','keith'),('dddddddd-0000-4000-8000-00000000000d','M2','m2','michelle');
insert into prc.workspace_members values ('cccccccc-0000-4000-8000-00000000000c',:'k','owner'),('dddddddd-0000-4000-8000-00000000000d',:'m','owner');
insert into prc.consulting_engagements (workspace_id,network,topic) values ('cccccccc-0000-4000-8000-00000000000c','GLG','t'),('dddddddd-0000-4000-8000-00000000000d','X','t');
insert into prc.app_users (email,display_name,password_hash) values ('a@x.test','A','h');
insert into prc.notifications (workspace_id,user_id,category,title,dedupe_key) values ('cccccccc-0000-4000-8000-00000000000c',:'k','c','t','d1'),('cccccccc-0000-4000-8000-00000000000c',:'m','c','t','d2');
set role authenticated; select pg_temp.as_user(:'k');
select pg_temp.expect('keith sees only his engagements', (select count(*)=1 from prc.consulting_engagements));
select pg_temp.expect('keith cannot create engagement in michelle ws', pg_temp.throws($$insert into prc.consulting_engagements (workspace_id,network,topic) values ('dddddddd-0000-4000-8000-00000000000d','a','b')$$));
select pg_temp.expect('keith cannot read app_users', pg_temp.throws($$select * from prc.app_users$$));
select pg_temp.expect('keith cannot read sessions/invitations', pg_temp.throws($$select * from prc.sessions$$) and pg_temp.throws($$select * from prc.invitations$$));
select pg_temp.expect('keith sees only his own notification', (select count(*)=1 from prc.notifications));
select pg_temp.expect('keith cannot create notifications', pg_temp.throws($$insert into prc.notifications (workspace_id,user_id,category,title,dedupe_key) values ('cccccccc-0000-4000-8000-00000000000c','22222222-0000-4000-8000-000000000001','c','t','zz')$$));
select pg_temp.expect('keith cannot set prefs for michelle', pg_temp.throws($$insert into prc.notification_preferences (workspace_id,user_id,category) values ('cccccccc-0000-4000-8000-00000000000c','22222222-0000-4000-8000-000000000002','x')$$));
insert into prc.notification_preferences (workspace_id,user_id,category,email) values ('cccccccc-0000-4000-8000-00000000000c',:'k','x',true);
update prc.consulting_engagements set stage='rate_accepted';
select pg_temp.expect('stage change is logged', (select count(*)=1 from prc.consulting_stage_history where to_stage='rate_accepted'));
select pg_temp.expect('cannot edit network (ownership-ish field)', pg_temp.throws($$update prc.consulting_engagements set network='z'$$));
select pg_temp.as_user(:'m');
select pg_temp.expect('michelle sees none of keith engagements', (select count(*)=1 and bool_and(network='X') from prc.consulting_engagements));
select pg_temp.expect('michelle sees none of keith stage history', (select count(*)=0 from prc.consulting_stage_history));
reset role;
select pg_temp.expect('app_users email unique case-insensitively', pg_temp.throws($$insert into prc.app_users (email,display_name) values ('A@X.test','B')$$));
select format('%s passed, %s failed', count(*) filter (where ok), count(*) filter (where not ok)) as result from _r;
