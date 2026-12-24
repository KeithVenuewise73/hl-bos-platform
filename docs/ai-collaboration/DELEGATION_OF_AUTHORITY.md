# Delegation of authority, as enforced

No separate HLG Delegation of Authority Policy was found in this repository or Google Drive on 2026-12-24. This is
an encoding of Keith's written directives in `packages/ace/src/authority.ts`. If a policy exists, it replaces this.

## Delegated (proceeds without asking)

Research, analysis, planning, drafting, code on a branch, testing, review, redeploying a listed staging app. Also:
reassigning stalled or failing work to the other provider once, and routine questions answered by the other provider.

## Reserved for Keith

New product build, production deployment, production database change, financial commitment, external communication,
purchase, spending limit increase, merge to `main`, access change, **and anything not on the delegated list**.

## How it is enforced

| Rule                                                                           | Where                       |
| ------------------------------------------------------------------------------ | --------------------------- |
| Reserved work is held, with a recommendation and evidence, until Keith decides | `proposeWork`, `createTask` |
| Other work carries on; only work that depends on the held item waits           | engine dependencies         |
| No AI tool can approve, raise a limit, lift the stop or reach production       | `apps/ace-hub/src/mcp.ts`   |
| Spend limits checked before every paid request                                 | `providers.ts`              |
| Silence is never approval: nothing times out into "approved"                   | no such code path           |
| At most 10 AI-proposed tasks a day per provider                                | `operations.ts`             |

Limit of this: an AI that describes reserved work as "research" gets it started. It still cannot do the reserved
thing, because ACE has no tool to deploy to production, pay or send. It can only spend within the set limit.

## Not yet enforced or built

No alert reaches Keith when something is urgent: urgent items head the report. Revenue cannot be linked to tasks.
Code work is not yet driven or deployed by the hub.
