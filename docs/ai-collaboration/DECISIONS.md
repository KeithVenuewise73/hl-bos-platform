# Decisions

## Made (by Keith)

- 2026-12-18 (D-04, agency decision register): AI budget maximum $50 a month; live AI disabled until budget
  corrections and credentials are verified.
- 2026-12-23: build the AI Collaboration Engine inside HL-BOS.

## Waiting for Keith (decision queue)

| Decision                                                                 | Recommendation                                            | Evidence                                                                     | Waits on it                      |
| ------------------------------------------------------------------------ | --------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------- |
| Close further HomeHuddle server issues (details given to Keith directly) | **Approve first**: urgent                                 | Read from deployed code, not exercised                                       | Only that fix                    |
| Merge PR 193                                                             | Approve once checks are green                             | Tests in `TEST_RESULTS.md`; deploys nothing                                  | Hub deployment                   |
| Deploy `admin-dashboard`, then merge `homehuddle` PR 5                   | Approve                                                   | 4 server tests, browser check against a stand-in                             | Only the admin page              |
| Deploy the ACE hub on Coolify                                            | Approve after PR 193                                      | Container built and run locally; Coolify answered 502 from the build session | Live AI-to-AI                    |
| AI API budget                                                            | Defer until the hub runs                                  | Nothing paid is needed to test a connector                                   | Unattended work without the apps |
| Public repository: keep or make private                                  | Make private, after checking GitHub Pages and plan limits | Both repositories are public                                                 | Nothing                          |
| HomeHuddle price, founder limit, trial length                            | Pick one of each                                          | The site states conflicting values                                           | Selling HomeHuddle               |

## Engineering decisions (by Claude, open to challenge)

- A new package, `packages/ace`, that reuses the Agency OS provider and budget code. It does not replace the Agency
  employee runtime, which keeps its own queue.
- No database migration yet: 0062 to 0070 are not approved or applied, and 0070 is taken by open PR 192.
- Tasks in no approval category (analysis, drafting) start without asking, because ACE cannot deploy, pay or send.
- A reply carried by hand can never approve anything.
- The live bridge is one hub that both providers connect to (MCP). Each key only reaches its own provider's roles.
  Consumer chat screens are not automated.
