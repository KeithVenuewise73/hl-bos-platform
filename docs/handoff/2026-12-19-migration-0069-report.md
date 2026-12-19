# Handoff report — migration 0069 (AI budget reservations), 2026-12-19

1. **Project and date.** HL-BOS Agency OS, 2026-12-19.
2. **Original task.** Keith: "Yes, write migration 0069 but don't apply it." Close the gap where the AI budget reservation rule existed only in the engine, not in the database.
3. **Executive summary.** Migration 0069 and its tests are written and pass locally. It is **not applied anywhere**. Applying it needs Keith's explicit approval.
4. **Work completed.** `supabase/migrations/20261219120000_hlbos_0069_ai_budget_reservations.sql` and `supabase/tests/69_ai_budget_reservations.sql` (18 assertions).
5. **What it does (coded, tested locally, not deployed).**
   - Holds the worst-case cost (max tokens x model price) before a call; refuses a call if spent + holds + this hold would pass the limit. A priced model with no token ceilings is refused.
   - Budget rows are locked during the check so concurrent calls are checked one at a time.
   - Settling releases the hold and records the true cost (even if above the hold, with an audit event).
   - `finish_run_unknown` keeps a hold counting when billing cannot be known; only a platform admin can resolve it (`resolve_unsettled`).
   - Hard ceiling: no monthly budget above $50 (the approved AI budget).
   - **Security fix found while writing it:** in 0012, `ai.finish_run` had no permission check, so any signed-in user could finish any run id and add arbitrary cost to a tenant's budget. 0069 requires `ai.run.create` on the run's tenant and refuses negative cost.
6. **Repo.** Branch `claude/amazing-gates-y1ceqb`, PR #191.
7. **Files.** The migration, the test, this report.
8. **Database changes.** None applied. Read-only check of Core: 0 budgets, 0 runs, so the $50 constraint cannot conflict with existing data.
9. **AI agents.** None changed. Live AI stays disabled.
10. **Testing (run locally, PostgreSQL 16, shim, real pgTAP).** All 69 migrations replay with 0 errors. Full suite: 64 files, 1,610 assertions ok, 0 not ok, 0 errors (was 1,592; +18 new). Existing 0012 tests (files 13 and 19) pass unchanged. Rollback rehearsed: after the rollback note the new functions and columns are gone (0/0), the old 0012 tests pass (6 and 24 ok), re-applying gives 3/2 again and the new tests pass (18 ok). Two of my first test drafts failed (row-level security hid ids from the test user); fixed in the tests, not the migration.
11. **Security.** See item 5. Not tested: true parallel sessions racing the lock (the lock is standard row locking, but I did not race two live sessions). CI runs the suite on the real Supabase stack.
12. **Deployment.** Not deployed. Not verified in production.
13. **Outstanding.** (a) The `ai-gateway` edge function still records cost 0 for failed calls; it should call `finish_run_unknown` for ambiguous failures and pass token ceilings to `begin_run` before live AI is enabled. (b) Whether a rejected provider call is billed is still UNVERIFIED. (c) The seeded `claude-latest` price row in 0012 is stale against verified pricing and the model is inactive; correct it before use.
14. **Decisions for Keith.** Approve (or not) applying 0069 to Core. Nothing is needed otherwise.
15. **Questions for ChatGPT.** Should unknown-billing holds expire automatically after a set period, or always need a person?
16. **Next.** Edge function change (a above); agent runtime foundation (R&D first).
17. **Status.** Coded and tested locally. Not applied. Not deployed.
