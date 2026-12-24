# Delegation of authority, as enforced

Source: Keith's directive of 2026-12-24, "HLG Executive Authorization - Continuous Autonomous Execution" (decision
D-23 in the agency decision register). Encoded in `packages/ace/src/authority.ts`. It replaces earlier blanket rules
that required his approval for routine production deployments, code merges and security remediation.

## Delegated (proceeds without asking)

Research, analysis, planning, drafting, code on a branch, testing, review, redeploying a listed staging app, website
maintenance, troubleshooting, monitoring, developing the AI employees, executing approved backlogs.

## Delegated with safeguards

Merge to `main`, routine production deployment within approved scope, security remediation, emergency containment,
reversible configuration change, rollback. These start at once. They finish only when the deliverable states its
`Tests:` and `Rollback:` and a real review by the other provider passes test evidence and security.

## Reserved for Keith

New product build, production database change, destructive production action, financial commitment or any new
expense, purchase, raising a spending limit, external communication, privilege expansion, repository visibility,
pricing and trial terms, **and anything not listed above**.

## How it is enforced

| Rule                                                                           | Where                       |
| ------------------------------------------------------------------------------ | --------------------------- |
| Reserved work is held, with a recommendation and evidence, until Keith decides | `proposeWork`, `createTask` |
| Safeguarded work cannot complete without tests, rollback and a passed review   | `engine.ts`                 |
| Other work carries on; only work that depends on the held item waits           | engine dependencies         |
| No AI tool can approve, raise a limit, lift the stop or reach production       | `apps/ace-hub/src/mcp.ts`   |
| Spend limits checked before every paid request                                 | `providers.ts`              |
| Silence is never approval: nothing times out into "approved"                   | no such code path           |
| Revenue initiatives are picked up in Keith's order                             | `authority.ts`              |

## Limits of this, stated plainly

- ACE classifies what an AI **says** its work involves. An AI that calls reserved work "research" gets it started.
  It still cannot do the reserved thing, because ACE has no tool to deploy to production, pay or send.
- The `Tests:` and `Rollback:` lines are statements. The reviewer judges them; software does not run them.
- The hub does not yet perform merges or production deployments itself. Today those are done by the build session.
- No alert reaches Keith when something is urgent. Urgent items head the report.
