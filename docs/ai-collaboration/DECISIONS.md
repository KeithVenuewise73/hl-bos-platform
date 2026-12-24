# Decisions

## Made (by Keith)

- 2026-12-18 (D-04, agency decision register): AI budget maximum $50 a month; live AI disabled until budget
  corrections and credentials are verified.
- 2026-12-23: build the AI Collaboration Engine inside HL-BOS.

## 2026-12-24: continuous autonomous execution (D-23)

See `DELEGATION_OF_AUTHORITY.md` and the agency decision register.

## Waiting for Keith (decision queue)

| Decision                                 | Recommendation                                            | Evidence                                   | Waits on it                      |
| ---------------------------------------- | --------------------------------------------------------- | ------------------------------------------ | -------------------------------- |
| Reconnect DigitalOcean; check the server | **Do first**                                              | Coolify 502 on every path; connector 401   | Hub deployment, live AI-to-AI    |
| AI API budget                            | Deferred by Keith until the hub runs                      | Nothing paid is needed to test a connector | Unattended work without the apps |
| Public repository: keep or make private  | Make private, after checking GitHub Pages and plan limits | Both repositories are public               | Nothing                          |
| HomeHuddle price, founder limit, trial   | Pick one of each                                          | The site states conflicting values         | Selling HomeHuddle               |

## Engineering decisions (by Claude, open to challenge)

- A new package, `packages/ace`, that reuses the Agency OS provider and budget code. It does not replace the Agency
  employee runtime, which keeps its own queue.
- No database migration yet: 0062 to 0070 are not approved or applied, and 0070 is taken by open PR 192.
- Delegated work starts without asking. ACE itself has no tool to deploy to production, pay or send.
- A reply carried by hand can never approve anything.
- The live bridge is one hub that both providers connect to (MCP). Each key only reaches its own provider's roles.
  Consumer chat screens are not automated.
