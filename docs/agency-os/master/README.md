# HLG AI Agency — master record

This folder is the **single, version-controlled source of truth** for the consolidated HLG AI Agency. It lives in the HL-BOS repository so there is one place to look, one history, and no parallel copy.

Created 2026-12-19. Owner: Keith Herman (CEO). Maintained by Claude Code (master engineering session). Independently reviewed by ChatGPT.

| File                                                       | What it is                                                                                      | Update when                           |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------- |
| [01-master-plan.md](01-master-plan.md)                     | Mission, scope, sequence, gates, and the two paths to revenue (manual first, autonomous later)  | Direction or sequence changes         |
| [02-status-tracker.md](02-status-tracker.md)               | Current-state inventory: completed, partial, blocked, unstarted — each with repository evidence | Any item changes status               |
| [03-backlog.md](03-backlog.md)                             | Ordered work, each item with its approval gate and proof required                               | Work is added, started or finished    |
| [04-decision-register.md](04-decision-register.md)         | Decisions made, decisions waiting on Keith, and approvals that have and have not been given     | A decision is made or requested       |
| [05-branch-reconciliation.md](05-branch-reconciliation.md) | Every Agency-related branch and pull request, and what to do with it                            | A branch is merged, closed or created |
| `../../handoff/`                                           | Dated handoff reports (17-section format) for ChatGPT                                           | After every meaningful task           |

## Rules for this folder

1. **One build.** No second Agency build, branch lineage or CRM. New work goes through the backlog, on the existing engine (`packages/agency-os`) and console (`apps/control-center`).
2. **Status words mean something.** Every item is exactly one of: **Proposed**, **Coded**, **Tested (local)**, **Deployed**, **Verified in production**. Nothing here is Deployed or Verified in production unless the evidence column says so.
3. **Evidence or it did not happen.** Each status cites a file, commit, test count or a read-only query. If I did not run it or see it, it says so.
4. **Approvals are never assumed.** The decision register records exactly what has been approved, once, and for what. An approval for one action does not carry to the next.
5. **Professional Revenue Center (PRC) stays separate.** No shared tables, keys, code paths or data with the Agency.
6. **No invented data.** Empty sections say they are empty and why.
