# Shared AI records

For ChatGPT, Claude and any later provider, so work can resume without Keith rebuilding the conversation.

**This repository is public. Nothing confidential goes in this folder.**

| File               | Holds                                |
| ------------------ | ------------------------------------ |
| `HANDOFF.md`       | Start here                           |
| `CURRENT_STATE.md` | What exists and what does not        |
| `TASK_QUEUE.md`    | What is next, and for whom           |
| `DECISIONS.md`     | Decisions made and decisions waiting |
| `BLOCKERS.md`      | What stops progress                  |
| `ARCHITECTURE.md`  | How the engine is put together       |
| `TEST_RESULTS.md`  | What was actually run                |
| `outbox/`          | Packets for an AI to answer          |
| `inbox/`           | Replies, one `.md` file each         |

Per-session completion reports stay in `docs/handoff/` (see its README). These files are updated by the AI doing
the work; the live task record is in the console (`apps/control-center/.data/ace/`, never committed).

AI employees: [EMPLOYEE_BACKLOG.md](./EMPLOYEE_BACKLOG.md). Cloud hub: `apps/ace-hub/README.md`.

What runs without asking: [DELEGATION_OF_AUTHORITY.md](./DELEGATION_OF_AUTHORITY.md).
