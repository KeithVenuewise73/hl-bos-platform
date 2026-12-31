# Execution loop, portfolio card fix and discovery sync

```
DATE: 2026-12-30
ASSIGNMENTS: mailbox #33 (and follow-up), #30 follow-up
DONE:
- Portfolio card: "waiting on you" reads open issues only; pull request checks are bounded; unknown is shown as unknown.
- Execution loop (packages/ace/src/loop.ts, scripts/loop.mts), stored in the private portfolio.json.
- Discovery sync client (scripts/discovery-sync.mts) for the Professional Revenue Center import API.
TESTED: workspace typecheck 36/36, lint, format, 3197 tests (26 skipped) before the sync client; ace 93 after it.
  Local PRC at bd1d404: 84 unit, 28 isolation, 140 browser checks; sync run against it with synthetic records.
NOT DONE: nothing merged or deployed; no production sync; no signed-in production check; no live AI provider.
CONTAINS: PR #207. Merge this instead of #207, not both.
```
