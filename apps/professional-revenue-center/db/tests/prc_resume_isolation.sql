-- prc_0003 isolation checks. Run after all three migrations; self-contained.
create temp table _r(name text, ok boolean); grant all on _r to public;
create or replace function pg_temp.expect(n text, ok boolean) returns void language plpgsql as $$ begin insert into _r values (n, ok); if not ok then raise warning 'FAIL: %', n; end if; end $$;
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$ begin perform set_config('prc.user_id', coalesce(u::text,''), false); end $$;
create or replace function pg_temp.throws(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
create or replace function pg_temp.affects(q text) returns int language plpgsql as $$ declare n int; begin execute q; get diagnostics n = row_count; return n; end $$;
\set k '33333333-0000-4000-8000-000000000001'
\set m '33333333-0000-4000-8000-000000000002'
\set kw 'eeeeeeee-0000-4000-8000-00000000000e'
\set mw 'ffffffff-0000-4000-8000-00000000000f'
insert into prc.workspaces (id,name,slug,profile_kind) values (:'kw','K3','k3','keith'),(:'mw','M3','m3','michelle');
insert into prc.workspace_members values (:'kw',:'k','owner'),(:'mw',:'m','owner');
insert into prc.opportunities (id,workspace_id,external_source_id,fingerprint,employer,title,category) values
  ('eeeeeeee-1111-4000-8000-00000000000e',:'kw','r1','r1','E','T','employment'),
  ('ffffffff-1111-4000-8000-00000000000f',:'mw','r2','r2','E','T','employment');
set role prc_user; select pg_temp.as_user(:'k');
insert into prc.resumes (workspace_id,version,filename,content) values (:'kw',1,'k.pdf','\x25504446');
insert into prc.resume_facts (workspace_id,fact) values (:'kw','keith fact');
insert into prc.cover_letters (workspace_id,opportunity_id,body) values (:'kw','eeeeeeee-1111-4000-8000-00000000000e','keith letter');
select pg_temp.expect('uploads and facts count as changes', (select generation=2 from prc.review_generations));
insert into prc.resume_facts (workspace_id,fact) values (:'kw','passing fact');
delete from prc.resume_facts where fact='passing fact';
select pg_temp.expect('adding then removing a fact never returns to an earlier state', (select generation=4 from prc.review_generations));
select pg_temp.expect('the counter cannot be rewritten', pg_temp.throws($$update prc.review_generations set generation=2$$));
select pg_temp.expect('owner reads his resume', (select count(*)=1 from prc.resumes));
select pg_temp.expect('cannot upload into another workspace', pg_temp.throws($$insert into prc.resumes (workspace_id,version,filename,content) values ('ffffffff-0000-4000-8000-00000000000f',1,'x.pdf','\x25')$$));
select pg_temp.expect('letter cannot point at another workspace opportunity', pg_temp.throws($$insert into prc.cover_letters (workspace_id,opportunity_id,body) values ('eeeeeeee-0000-4000-8000-00000000000e','ffffffff-1111-4000-8000-00000000000f','x')$$));
select pg_temp.expect('cannot re-home a resume', pg_temp.throws($$update prc.resumes set workspace_id='ffffffff-0000-4000-8000-00000000000f'$$));
select pg_temp.as_user(:'m');
select pg_temp.expect('other member sees no resume', (select count(*)=0 from prc.resumes));
select pg_temp.expect('other member sees no facts', (select count(*)=0 from prc.resume_facts));
select pg_temp.expect('other member sees no counter', (select count(*)=0 from prc.review_generations));
select pg_temp.expect('other member sees no letters', (select count(*)=0 from prc.cover_letters));
select pg_temp.expect('other member cannot overwrite the resume', pg_temp.affects($$update prc.resumes set filename='stolen.pdf'$$)=0);
select pg_temp.expect('other member cannot delete facts', pg_temp.affects($$delete from prc.resume_facts$$)=0);
select pg_temp.expect('other member cannot approve the letter', pg_temp.affects($$update prc.cover_letters set approved_at=now()$$)=0);
select pg_temp.as_user(null);
select pg_temp.expect('no user sees nothing', (select count(*)=0 from prc.resumes));
reset role;
select pg_temp.expect('anon and service_role have no access', not has_table_privilege('anon','prc.resumes','select') and not has_table_privilege('authenticated','prc.cover_letters','select') and not has_table_privilege('service_role','prc.resume_facts','select'));
select format('%s passed, %s failed', count(*) filter (where ok), count(*) filter (where not ok)) as result from _r;
