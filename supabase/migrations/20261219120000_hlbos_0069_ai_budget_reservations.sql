-- HL-BOS 0069: AI budget reservations in the database.
--
-- STATUS: WRITTEN AND TESTED LOCALLY ONLY. NOT APPLIED to any database. Applying it needs Keith's explicit approval.
--
-- Why: the engine (packages/agency-os/src/ai.ts) reserves the worst-case cost BEFORE each provider call and settles it
-- afterwards. The database gateway (0012) did not: ai.within_budget compared only money already spent, so many
-- concurrent calls could each pass the check and together overshoot the budget. This brings the database to the same
-- rule as the engine.
--
-- What changes:
--   1. ai.runs gets reserved_usd (the worst case held while a call is in flight) and billing_unknown (a failed call
--      whose billing cannot be known keeps counting until a person resolves it).
--   2. ai.begin_run takes optional max token counts. For any model with a price, it holds
--      max_in * input_cost + max_out * output_cost, and refuses if spent + holds + this hold would pass the limit.
--      A priced model with no token ceilings is refused: no unbounded calls. The budget row is locked so two
--      concurrent calls cannot both pass.
--   3. ai.finish_run now needs ai.run.create on the run's tenant (0012 let ANY signed-in user finish ANY run id and
--      add arbitrary cost to its budget), refuses negative cost, and records the TRUE cost even if it exceeded the hold.
--   4. ai.finish_run_unknown and ai.resolve_unsettled handle calls whose billing is unknown.
--   5. A hard ceiling: no monthly budget may exceed $50 (the owner-approved AI budget). Raising it is a new migration.
--
-- Not changed: the ai-gateway edge function still records cost 0 for a failed call. Whether a rejected provider call
-- is billed is UNVERIFIED; the function should call finish_run_unknown for ambiguous failures before live AI is enabled.
-- Live AI stays disabled. Core has 0 budgets and 0 runs today, so the new constraint cannot conflict with existing data.
--
-- rollback: (restores the 0012 behaviour; run in this order)
--   drop function if exists ai.resolve_unsettled(bigint, numeric);
--   drop function if exists ai.finish_run_unknown(bigint);
--   drop function if exists ai.committed_usd(uuid);
--   drop function if exists ai.begin_run(uuid, extensions.citext, integer, extensions.citext, uuid, integer, integer);
--   alter table ai.budgets drop constraint if exists budgets_within_approved_ceiling;
--   alter table ai.runs drop column if exists billing_unknown, drop column if exists reserved_usd;
--   then re-create ai.within_budget, ai.begin_run (5 args) and ai.finish_run from 20260725100300_hlbos_0012_ai_gateway.sql.

alter table ai.runs add column if not exists reserved_usd numeric(12,6) not null default 0;
alter table ai.runs add column if not exists billing_unknown boolean not null default false;
do $$ begin
  alter table ai.runs add constraint runs_reserved_nonneg check (reserved_usd >= 0);
exception when duplicate_object then null; end $$;
comment on column ai.runs.reserved_usd is 'Worst-case cost held while the call is in flight (or while billing is unknown). Not spend.';
comment on column ai.runs.billing_unknown is 'True when a failed call may or may not have been billed. Its hold keeps counting until ai.resolve_unsettled.';

do $$ begin
  alter table ai.budgets add constraint budgets_within_approved_ceiling check (limit_usd <= 50);
exception when duplicate_object then null; end $$;

-- Money held by calls that have not settled: in flight, or failed with unknown billing.
create or replace function ai.committed_usd(p_tenant uuid)
returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce(sum(r.reserved_usd), 0)
    from ai.runs r
   where r.tenant_id = p_tenant and (r.status = 'pending' or r.billing_unknown);
$$;
revoke all on function ai.committed_usd(uuid) from public, anon;
grant execute on function ai.committed_usd(uuid) to authenticated;

-- true if there is no budget, or spent + held money is still below every limit.
create or replace function ai.within_budget(p_tenant uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (
    select 1 from ai.budgets b
     where b.tenant_id = p_tenant and b.spent_usd + ai.committed_usd(p_tenant) >= b.limit_usd
  );
$$;
revoke all on function ai.within_budget(uuid) from public, anon;
grant execute on function ai.within_budget(uuid) to authenticated;

drop function if exists ai.begin_run(uuid, extensions.citext, integer, extensions.citext, uuid);

create or replace function ai.begin_run(
  p_tenant uuid, p_prompt extensions.citext, p_version integer, p_model extensions.citext,
  p_correlation uuid default null, p_max_input_tokens integer default null, p_max_output_tokens integer default null)
returns bigint language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id bigint;
  v_in numeric; v_out numeric; v_hold numeric(12,6);
  b record;
begin
  if not identity.has_permission(p_tenant, 'ai.run.create') then
    raise exception 'insufficient privilege to run AI' using errcode = 'insufficient_privilege';
  end if;

  select m.input_cost, m.output_cost into v_in, v_out from ai.models m where m.key = p_model;
  v_in := coalesce(v_in, 0); v_out := coalesce(v_out, 0);

  if (v_in > 0 or v_out > 0) then
    if p_max_input_tokens is null or p_max_output_tokens is null or p_max_input_tokens < 0 or p_max_output_tokens < 0 then
      raise exception 'a priced model needs max input and output token ceilings so the worst case can be reserved'
        using errcode = 'invalid_parameter_value';
    end if;
    v_hold := (p_max_input_tokens * v_in + p_max_output_tokens * v_out)::numeric(12,6);
  else
    v_hold := 0;
  end if;

  -- Lock this tenant's budget rows so concurrent calls are checked one at a time.
  for b in select * from ai.budgets where tenant_id = p_tenant for update loop
    if b.spent_usd + ai.committed_usd(p_tenant) >= b.limit_usd
       or b.spent_usd + ai.committed_usd(p_tenant) + v_hold > b.limit_usd then
      perform audit.log_security_event('ai.run.budget_exceeded','denied','warning',
        p_tenant,'ai.runs',null,
        jsonb_build_object('prompt',p_prompt,'period',b.period::text,'reserve_usd',v_hold));
      raise exception 'AI budget exceeded for tenant' using errcode = 'insufficient_privilege';
    end if;
  end loop;

  insert into ai.runs (tenant_id, prompt_key, prompt_version, model_key, actor_id, status, correlation_id, reserved_usd)
  values (p_tenant, p_prompt, p_version, p_model, auth.uid(), 'pending', p_correlation, v_hold)
  returning id into v_id;
  return v_id;
end; $$;
revoke all on function ai.begin_run(uuid, extensions.citext, integer, extensions.citext, uuid, integer, integer) from public, anon;
grant execute on function ai.begin_run(uuid, extensions.citext, integer, extensions.citext, uuid, integer, integer) to authenticated;

create or replace function ai.finish_run(
  p_run bigint, p_input_tokens integer, p_output_tokens integer, p_cost_usd numeric, p_status ai.run_status default 'succeeded')
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_tenant uuid; v_reserved numeric;
begin
  select r.tenant_id, r.reserved_usd into v_tenant, v_reserved from ai.runs r where r.id = p_run and r.status = 'pending' for update;
  if not found then raise exception 'run % not found or already finished', p_run using errcode = 'no_data_found'; end if;
  if not identity.has_permission(v_tenant, 'ai.run.create') then
    raise exception 'insufficient privilege to finish this AI run' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(p_cost_usd, 0) < 0 then
    raise exception 'cost cannot be negative' using errcode = 'invalid_parameter_value';
  end if;

  update ai.runs
     set input_tokens = p_input_tokens, output_tokens = p_output_tokens,
         cost_usd = coalesce(p_cost_usd, 0), status = p_status, finished_at = now()
   where id = p_run;
  -- the hold ends here (status no longer pending); the real cost becomes spend
  update ai.budgets set spent_usd = spent_usd + coalesce(p_cost_usd, 0) where tenant_id = v_tenant;
  if coalesce(p_cost_usd, 0) > v_reserved then
    perform audit.log_security_event('ai.run.exceeded_reservation','allowed','warning',
      v_tenant,'ai.runs',p_run::text,
      jsonb_build_object('reserved_usd',v_reserved,'actual_usd',p_cost_usd));
  end if;
  perform events.emit('ai.run.completed', v_tenant, jsonb_build_object('run', p_run, 'status', p_status, 'cost', p_cost_usd));
end; $$;
revoke all on function ai.finish_run(bigint, integer, integer, numeric, ai.run_status) from public, anon;
grant execute on function ai.finish_run(bigint, integer, integer, numeric, ai.run_status) to authenticated;

-- A call failed in a way where billing cannot be known (timeout, server error). The hold keeps counting.
create or replace function ai.finish_run_unknown(p_run bigint)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_tenant uuid;
begin
  select r.tenant_id into v_tenant from ai.runs r where r.id = p_run and r.status = 'pending' for update;
  if not found then raise exception 'run % not found or already finished', p_run using errcode = 'no_data_found'; end if;
  if not identity.has_permission(v_tenant, 'ai.run.create') then
    raise exception 'insufficient privilege to finish this AI run' using errcode = 'insufficient_privilege';
  end if;
  update ai.runs set status = 'failed', billing_unknown = true, finished_at = now() where id = p_run;
  perform audit.log_security_event('ai.run.billing_unknown','allowed','warning',v_tenant,'ai.runs',p_run::text,null);
end; $$;
revoke all on function ai.finish_run_unknown(bigint) from public, anon;
grant execute on function ai.finish_run_unknown(bigint) to authenticated;

-- A platform admin settles an unknown-billing run once the provider's usage report shows what it cost (0 releases it).
create or replace function ai.resolve_unsettled(p_run bigint, p_actual_cost_usd numeric)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_tenant uuid;
begin
  if not identity.is_platform_admin() then
    raise exception 'only a platform admin can resolve an unsettled AI run' using errcode = 'insufficient_privilege';
  end if;
  if p_actual_cost_usd is null or p_actual_cost_usd < 0 then
    raise exception 'actual cost must be zero or more' using errcode = 'invalid_parameter_value';
  end if;
  select r.tenant_id into v_tenant from ai.runs r where r.id = p_run and r.billing_unknown for update;
  if not found then raise exception 'run % is not awaiting resolution', p_run using errcode = 'no_data_found'; end if;
  update ai.runs set billing_unknown = false, cost_usd = p_actual_cost_usd where id = p_run;
  update ai.budgets set spent_usd = spent_usd + p_actual_cost_usd where tenant_id = v_tenant;
  perform audit.log_security_event('ai.run.billing_resolved','allowed','info',v_tenant,'ai.runs',p_run::text,
    jsonb_build_object('actual_usd',p_actual_cost_usd));
end; $$;
revoke all on function ai.resolve_unsettled(bigint, numeric) from public, anon;
grant execute on function ai.resolve_unsettled(bigint, numeric) to authenticated;
