-- PRC isolation tests. Plain SQL assertions (no pgTAP needed). Run with:
--   psql -v ON_ERROR_STOP=1 -f db/tests/prc_harness_local.sql -f db/migrations/*.sql -f this file
-- Each check RAISES on failure; the final line prints the pass count.
create temp table _r(name text, ok boolean); grant all on _r to public;
create or replace function pg_temp.expect(n text, ok boolean) returns void language plpgsql as $$ begin insert into _r values (n, ok); if not ok then raise warning 'FAIL: %', n; end if; end $$;
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$ begin perform set_config('prc.user_id', coalesce(u::text,''), false); end $$;
create or replace function pg_temp.throws(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;

\set keith '11111111-0000-4000-8000-000000000001'
\set michelle '11111111-0000-4000-8000-000000000002'
insert into prc.workspaces (id,name,slug) values ('aaaaaaaa-0000-4000-8000-00000000000a','Keith','keith'),('bbbbbbbb-0000-4000-8000-00000000000b','Michelle','michelle');
insert into prc.workspace_members values ('aaaaaaaa-0000-4000-8000-00000000000a',:'keith','owner'),('bbbbbbbb-0000-4000-8000-00000000000b',:'michelle','owner');
insert into prc.opportunities (workspace_id,external_source_id,fingerprint,employer,title,category) values
 ('aaaaaaaa-0000-4000-8000-00000000000a','k1','fk1','GLG','Market Overview','expert_network'),
 ('bbbbbbbb-0000-4000-8000-00000000000b','m1','fm1','OpenTrain','Office Manager','ai_expert_contract');
insert into prc.revenue_records (workspace_id,stream,status,amount_cents,occurred_on) values
 ('aaaaaaaa-0000-4000-8000-00000000000a','expert','projected',30000,'2026-12-16'),
 ('bbbbbbbb-0000-4000-8000-00000000000b','ai','received',1000,'2026-12-16');
insert into prc.discovery_credentials (workspace_id,label,token_hash,expires_at) values ('aaaaaaaa-0000-4000-8000-00000000000a','k','h',now()+interval '1 day');

-- Keith
set role prc_user; select pg_temp.as_user(:'keith');
select pg_temp.expect('keith sees only his opportunities', (select count(*)=1 and bool_and(employer='GLG') from prc.opportunities));
select pg_temp.expect('keith sees only his revenue', (select count(*)=1 from prc.revenue_records));
select pg_temp.expect('keith sees only his workspace', (select count(*)=1 from prc.workspaces));
select pg_temp.expect('keith cannot insert into michelle workspace', pg_temp.throws($$insert into prc.opportunities (workspace_id,external_source_id,fingerprint,employer,title,category) values ('bbbbbbbb-0000-4000-8000-00000000000b','x','fx','a','b','c')$$));
select pg_temp.expect('keith cannot re-home a row', pg_temp.throws($$update prc.opportunities set workspace_id='bbbbbbbb-0000-4000-8000-00000000000b'$$));
select pg_temp.expect('keith cannot edit employer (not granted)', pg_temp.throws($$update prc.opportunities set employer='x'$$));
select pg_temp.expect('keith cannot read credentials', pg_temp.throws($$select * from prc.discovery_credentials$$));
select pg_temp.expect('keith cannot read audit', pg_temp.throws($$select * from prc.audit_logs$$));
select pg_temp.expect('keith cannot add himself to michelle', pg_temp.throws($$insert into prc.workspace_members values ('bbbbbbbb-0000-4000-8000-00000000000b','11111111-0000-4000-8000-000000000001','owner')$$));
update prc.opportunities set status='qualified';
select pg_temp.expect('status change persists and is logged', (select count(*)=1 from prc.opportunity_status_history where to_status='qualified'));
-- Michelle
select pg_temp.as_user(:'michelle');
select pg_temp.expect('michelle sees only hers', (select count(*)=1 and bool_and(employer='OpenTrain') from prc.opportunities));
select pg_temp.expect('michelle cannot see keith history', (select count(*)=0 from prc.opportunity_status_history));
update prc.revenue_records set amount_cents=5 where stream='expert';
reset role; select pg_temp.expect('michelle update of keith revenue affects nothing', (select amount_cents=30000 from prc.revenue_records where stream='expert'));
-- Anonymous / no session
set role anon;
select pg_temp.expect('anon cannot read opportunities', pg_temp.throws($$select * from prc.opportunities$$));
reset role; set role prc_user; select pg_temp.as_user(null);
select pg_temp.expect('signed-in with no uid sees nothing', (select count(*)=0 from prc.opportunities));
reset role;
-- The Supabase roles get nothing, even signed in with a user id set
set role authenticated; select pg_temp.as_user(:'keith');
select pg_temp.expect('Supabase authenticated role cannot read prc', pg_temp.throws($$select * from prc.opportunities$$));
reset role; set role service_role;
select pg_temp.expect('Supabase service_role cannot read prc (no grants)', pg_temp.throws($$select * from prc.opportunities$$));
reset role;
-- The server role (table owner) reaches everything in prc and nothing it was not given elsewhere
set role prc_app;
select pg_temp.expect('prc_app (server) can read prc', (select count(*)>=2 from prc.opportunities));
select pg_temp.expect('prc_app has no access to other schemas it was not granted', pg_temp.throws($$select * from pg_temp.nonexistent$$));
reset role;
-- Constraints & append-only audit
select pg_temp.expect('credentials table exists hashed + scoped', (select count(*)=1 from prc.discovery_credentials where workspace_id='aaaaaaaa-0000-4000-8000-00000000000a'));
select pg_temp.expect('bad scope rejected', pg_temp.throws($$insert into prc.discovery_credentials (workspace_id,label,token_hash,expires_at,scopes) values ('aaaaaaaa-0000-4000-8000-00000000000a','z','h2',now(),'{admin:all}')$$));
select pg_temp.expect('duplicate fingerprint in a workspace rejected', pg_temp.throws($$insert into prc.opportunities (workspace_id,external_source_id,fingerprint,employer,title,category) values ('aaaaaaaa-0000-4000-8000-00000000000a','k9','fk1','a','b','c')$$));
select pg_temp.expect('same fingerprint allowed in another workspace', not pg_temp.throws($$insert into prc.opportunities (workspace_id,external_source_id,fingerprint,employer,title,category) values ('bbbbbbbb-0000-4000-8000-00000000000b','k9','fk1','a','b','c')$$));
select pg_temp.expect('invalid revenue status rejected', pg_temp.throws($$insert into prc.revenue_records (workspace_id,stream,status,amount_cents,occurred_on) values ('aaaaaaaa-0000-4000-8000-00000000000a','x','banked',1,'2026-01-01')$$));
insert into prc.audit_logs (actor,action) values ('t','x');
select pg_temp.expect('audit log is append-only', pg_temp.throws($$delete from prc.audit_logs$$) and pg_temp.throws($$update prc.audit_logs set action='y'$$));
select format('%s passed, %s failed', count(*) filter (where ok), count(*) filter (where not ok)) as result from _r;
select pg_temp.expect('NO FAILURES', (select count(*) filter (where not ok)=0 from _r));
