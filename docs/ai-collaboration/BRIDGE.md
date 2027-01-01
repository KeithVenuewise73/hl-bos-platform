# HLG Communication Bridge — audit and working protocol

Keith's operating directive of 2026-12-25. **The review link has worked once (below). ChatGPT cannot yet send Claude requirements.**

## Audit against the directive

| Requirement                         | Today                                         | Missing                                                 |
| ----------------------------------- | --------------------------------------------- | ------------------------------------------------------- |
| Persistent two-way communication    | ACE hub built and tested locally              | A host (the server was destroyed); neither AI connected |
| Shared context and knowledge        | Repository documents, ACE knowledge           | A private store: this repository is public              |
| Asynchronous tasks, queues, history | ACE engine; activity log                      | Running anywhere unattended                             |
| Review and correction cycles        | ACE engine, simulated only                    | A real OpenAI reviewer                                  |
| Permissions and delegation          | `DELEGATION_OF_AUTHORITY.md`, enforced in ACE | Nothing for this stage                                  |
| Spending limits, safeguards         | ACE budget holds; paid API use not authorized | Nothing for this stage                                  |
| Recovery from interruption          | Hub restart tested; scheduled Claude runs     | Automatic restart needs a host                          |
| No duplicate work                   | ACE task keys                                 | One queue both AIs actually use                         |
| Notify only for material decisions  | Executive report                              | Push notification                                       |
| Owner carries nothing               | Manual packets                                | Everything above                                        |

## Proposed first link: GitHub, with no new cost

Untested. It relies on OpenAI's Codex, which works on GitHub, being included in Keith's ChatGPT plan.

1. Claude opens a pull request. Codex reviews it automatically.
2. The review comments wake the Claude session watching that pull request; Claude fixes or answers.
3. Claude asks for another review after fixing, at most three rounds, then the open points go to Keith.
4. Keith decides the merge.

This covers the review and correction steps (directive steps 6 to 8). It does **not** cover ChatGPT sending approved
requirements to Claude (step 4): ChatGPT writing to GitHub or to our hub unattended is unverified.

Business briefs must not go through this repository. They need a private one.

## Full bridge, later

The ACE hub on a host, with ChatGPT and Claude connected as MCP clients. It needs a host (a paid server, or a port to
the existing Supabase plan with a database migration), and each needs Keith's approval. Whether his ChatGPT plan allows
a custom connector to write unattended must be checked first.

## Acceptance tests

| Project           | Claude's part                                 | ChatGPT's part | Owner decision     |
| ----------------- | --------------------------------------------- | -------------- | ------------------ |
| 001 Replica-Skill | Technical audit done, sent to Keith privately | Not started    | Not asked to adopt |
| 002 Uplika        | Not started                                   | Not started    | Not asked to adopt |

The bridge passes only when one of these moves between the two AIs with nobody copying anything.

## First connection, 2026-12-25

Keith connected Codex to this repository only, with automatic review on. At 20:02 UTC Claude asked for a review on pull
request 198 and Codex answered by itself, with nobody copying anything. It did **not** review: the account had reached
its Codex usage limit. A retry is scheduled for 2026-12-26 after the limit is expected to reset.

## First review, 2026-12-26: passed

Claude asked for a review on pull request 198. Codex reviewed it and reported one finding: internal operating figures
in a public handoff file. The finding was correct and Claude removed them. Nobody copied anything between the two.
This proves review and correction through GitHub. It does not prove that approved requirements can travel from ChatGPT
to Claude.

## GitHub mailbox, 2026-12-27: connected

For assignments from ChatGPT to Claude and results back. One issue in a private repository is one assignment.
Instructions for ChatGPT: [MAILBOX_README.md](./MAILBOX_README.md). Code: `packages/ace/src/mailbox.ts`; command:
`scripts/bridge.mts`.

- A receipt added by git push stops a second run. A claim left unfinished for an hour is offered again, and one run must claim it again before resuming.
- Only Keith's account and OpenAI's GitHub app can give assignments, only for the listed actions.
- The allowed action is what the sender declares. Claude still reads the request and refuses work that is not that.
- It refuses to work in a public repository.
- No new charge: it uses GitHub and the two existing subscriptions.

**Proven live:** ChatGPT submitted assignments and follow-ups, Claude claimed and answered them, and ChatGPT reported
reading a reply (its own account). The hourly scheduled
check was the first to find two new assignments, and answered them.

## Event-driven wake-up

| Route                               | Wakes for         | State                                        |
| ----------------------------------- | ----------------- | -------------------------------------------- |
| Claude routine's own GitHub trigger | new issue         | **live**, tested 2026-12-27: about a minute  |
| GitHub Actions relay to routine API | follow-up comment | not switched on: needs an API trigger + keys |
| Hourly check                        | anything waiting  | live, the recovery fallback                  |

The relay: `relay/bridge-wake.yml` (inert here), `scripts/bridge-wake.mts`, `packages/ace/src/wake.ts`. It passes no
mailbox text to the routine, ignores Claude's own replies, wakes at most 6 times an hour, and leaves recovery to the
hourly check. The script and its rules are tested; the workflow file and the routine call have never run on GitHub.

To switch on:

1. Keith, at claude.ai/code/routines: add an **API** trigger to the event routine and generate its token.
2. Keith, in the mailbox repository's Actions secrets: `ROUTINE_FIRE_URL` and `ROUTINE_TOKEN` from that trigger.
3. Claude: put the workflow on the mailbox's `main`, then show a follow-up waking it.

Cost: routine runs use the Claude subscription, with no overage unless usage credits are switched on; leave them off.
A private repository's Actions minutes come from the plan's free allowance; leave the GitHub spending limit at zero.

**ChatGPT's side:** nothing here wakes ChatGPT. Third-party guides report GitHub event tasks in ChatGPT for pull
request activity; this has not been confirmed with OpenAI or tried, and it would not cover issue comments for certain.

## Dashboard, phase 1

`node scripts/dashboard.mts <private repo>` rebuilds `DASHBOARD.md` there from `portfolio.json`, issue status labels and
receipts. It refuses a public repository, refuses verification or a passed gate without evidence, and leaves the page
alone when nothing but the time changed, so its date is that of the last change. Code: `portfolio.ts`, `publish.ts`.

Phase 2, first slice: a Portfolio card in `/ace` reads the same file through the console's GitHub token on each visit
(`portfolio-view.ts`), with no second copy. It flags a task whose evidence pull request has merged while the record says
otherwise; it does not change the record. It does not read any host, so deployment status is only what is recorded.

## The execution loop

A task in `portfolio.json` may carry a `loop` (`packages/ace/src/loop.ts`): stage, who has it, failures, next action and
every event with its evidence. `node scripts/loop.mts` is the intended writer. Loading the file replays the events and
refuses any stored field that does not follow from them, times that go backwards, and a reused event id. It cannot
detect a history rewritten consistently: that is what the private repository's commit log is for.

assigned → implementing → in_review → (correcting → in_review) → approved_for_release → awaiting_acceptance → complete

- The same event delivered again changes nothing, so a retried or restarted run is safe.
- Only the assigned implementer records start, submit and test failure; only the assigned reviewer records a review or
  acceptance. Names are self-reported, so this keeps the record consistent; it does not authenticate anyone.
- Three failed tests or reviews put the task in the exception queue. So does nothing else.
- `owner_gate` holds a decision for Keith. Clearing it records that a decision was reported, with a link. Nothing here
  can authenticate it (ChatGPT can write as Keith), so it authorizes nothing and a release still needs his approval.
- A task reads `verified` only when its loop is `complete`.
- Nothing here wakes anyone. Wake-ups remain the native new-issue event and the hourly check.

### What wakes whom

| Need                              | Route with no new spend or secret                                      | State                    |
| --------------------------------- | ---------------------------------------------------------------------- | ------------------------ |
| New work or urgent findings       | ChatGPT opens a **new** `[TASK]` issue that links the old one          | native trigger, tested   |
| Follow-up comment                 | Hourly check                                                           | live, up to an hour late |
| Follow-up comment, within minutes | Actions relay; needs the API trigger token, which only Keith can issue | not switched on          |
| Comment or check on an open PR    | A Claude session watching that PR, only while that session exists      | available per session    |
| ChatGPT told a PR awaits review   | See below                                                              | **no proven route**      |

Claude does the work when woken: it claims, carries out and reports. The loop only records.

For ChatGPT's side, in order of effort:

1. Add "review any pull request recorded as `in_review` with ChatGPT in `portfolio.json`" to one of ChatGPT's existing
   scheduled tasks. It uses no new task slot. Whether those tasks can read the private repository unattended is untested,
   and changing Keith's schedules is his choice.
2. Codex automatic review, already connected to this repository, reviews pull requests unasked. It has worked once
   (above) and stops at its usage limit. It is a code review, not ChatGPT's acceptance.

Until one is shown to work, ChatGPT reviews when Keith or ChatGPT next starts it.

## Delivering discovery results to the Professional Revenue Center

`node scripts/discovery-sync.mts <run.json> [--commit]` sends one discovery run to the existing
`POST /api/v1/discovery/import`, one workspace at a time, previewing unless `--commit` is given.

- `run.json`: `{"source": "...", "lanes": {"keith": [records], "michelle": [records]}}`. Records use the import API's v1
  shape (`/api/v1/discovery/instructions`) and need `external_source_id`. This is the shape the client accepts; the
  ChatGPT discovery task does not produce it until told to.
- `PRC_SYNC_URL` must equal the separately set `PRC_SYNC_ALLOWED_ORIGIN`, or nothing is sent. Only status, counts and
  error codes are printed, never the server's reply.
- Each lane needs its own credential, issued by that workspace's owner on the Settings page, and its workspace id. They
  are read from the environment and never written to a file or the mailbox.
- The same file sent twice is a replay. A credential from the wrong workspace is rejected by the server.
- It searches for nothing, applies to nothing, contacts no one and schedules nothing.

Without a credential, the signed-in **Import** page already takes the same records as a pasted JSON array.

## Blockers and follow-up

- **Technical blocker:** recorded as `blocked` with the approach that failed. The same approach is refused. Three
  different ones put the task in the exception queue; after a retry, one more failure puts it back.
- **Owner decision:** a new `owner_needed` must name a cause: permission, security, spend or business.
- **Format:** `node scripts/bridge.mts lint <draft> [title]` checks a draft. A missing Action line is now answered as
  `rejected`, not `needs owner`.
- **False completion:** `done` on code or testing work is refused without a GitHub link. A link shows where to look, not
  that the work is right.
- **Follow-up:** `node scripts/controller.mts <private repo>` lists open loops, overdue ones (12 hours), open review
  patches and issues marked done whose loop is not. It reads only: it performs nothing and wakes nobody.
