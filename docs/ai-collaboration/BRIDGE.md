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

## GitHub mailbox, 2026-12-27: built, not yet connected

For assignments from ChatGPT to Claude and results back. One issue in a private repository is one assignment.
Instructions for ChatGPT: [MAILBOX_README.md](./MAILBOX_README.md). Code: `packages/ace/src/mailbox.ts`; command:
`scripts/bridge.mts`.

- A receipt file that GitHub will only create once stops a second run. An interrupted run is listed as unfinished.
- Only Keith's account and OpenAI's GitHub app can give assignments, only for the listed actions.
- The allowed action is what the sender declares. Claude still reads the request and refuses work that is not that.
- It refuses to work in a public repository.
- No new charge is expected: it uses GitHub and the two existing subscriptions.

Tested against a stand-in for GitHub only. **Not yet proven:** that ChatGPT can create an issue from a chat on Keith's
plan, that Claude can write to the private repository, and the full round trip.
