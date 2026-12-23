# Decisions

## Made (by Keith)

- 2026-12-18 (D-04, agency decision register): AI budget maximum $50 a month; live AI disabled until budget
  corrections and credentials are verified.
- 2026-12-23: build the AI Collaboration Engine inside HL-BOS.

## Waiting for Keith

1. Authorize incremental AI API spend for ACE. The 2026-12-23 directive calls $50 "proposed, pending approval", so
   none is authorized and nothing in the console can spend.
2. Keep this repository public, or make it private.
3. HomeHuddle: one price, one founder limit (100 or 150), one trial length (14 or 30 days).
4. Approve building the HomeHuddle release items.
5. Deploy the HomeHuddle admin sign-in function, then merge `homehuddle` pull request 5.
6. Deploy the ACE hub to Coolify.

## Engineering decisions (by Claude, open to challenge)

- A new package, `packages/ace`, that reuses the Agency OS provider and budget code. It does not replace the Agency
  employee runtime, which keeps its own queue.
- No database migration yet: 0062 to 0070 are not approved or applied, and 0070 is taken by open PR 192.
- Tasks in no approval category (analysis, drafting) start without asking, because ACE cannot deploy, pay or send.
- A reply carried by hand can never approve anything.
- The live bridge is one hub that both providers connect to (MCP). Each key only reaches its own provider's roles.
  Consumer chat screens are not automated.
