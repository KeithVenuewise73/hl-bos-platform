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

## Event-driven wake-up: built, tested with stand-ins, not switched on

| Route                                   | New task | Follow-up comment     | Needs                        |
| --------------------------------------- | -------- | --------------------- | ---------------------------- |
| Claude routine's own GitHub trigger     | yes      | no (not a listed one) | a routine                    |
| GitHub Actions relay to the routine API | yes      | yes                   | a routine and two secrets    |
| Hourly check (running now)              | yes      | yes                   | nothing; up to an hour's lag |

The relay: `relay/bridge-wake.yml` (inert here), `scripts/bridge-wake.mts`, `packages/ace/src/wake.ts`. It passes no
mailbox text to the routine, ignores Claude's own replies, wakes at most 6 times an hour, and leaves recovery to the
hourly check. The script and its rules are tested; the workflow file and the routine call have never run on GitHub.

To switch on, after this is merged:

1. Keith, at claude.ai/code/routines: a new routine with the mailbox and this repository, **no connectors**, and an API
   trigger. Its prompt: check the bridge mailbox as its README describes, pushing receipts to the mailbox's `main`.
2. Keith, in the mailbox repository's Actions secrets: `ROUTINE_FIRE_URL` and `ROUTINE_TOKEN` from that trigger.
3. Claude: copy the workflow into the mailbox, then show one task and one follow-up waking it.

Still to verify live: that the routine's session may push receipts to `main`, and can post on the issue.

Cost: routine runs use the Claude subscription, with no overage unless usage credits are switched on; leave them off.
A private repository's Actions minutes come from the plan's free allowance; leave the GitHub spending limit at zero.

**ChatGPT's side:** nothing here wakes ChatGPT. Third-party guides report GitHub event tasks in ChatGPT for pull
request activity; this has not been confirmed with OpenAI or tried, and it would not cover issue comments for certain.

## Dashboard, phase 1

`node scripts/dashboard.mts <private repo>` rebuilds `DASHBOARD.md` there from `portfolio.json`, issue status labels and
receipts. It refuses a public repository, refuses verification or a passed gate without evidence, and leaves the page
alone when nothing but the time changed, so its date is that of the last change. Code: `portfolio.ts`, `publish.ts`.

Phase 2, not built: a portfolio section in `/ace` reading the same file through the console's GitHub access, with no
second copy of the data.
