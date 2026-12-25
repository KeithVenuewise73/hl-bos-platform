# Delegation of authority, as enforced

Source: Keith's directive of 2026-12-24, "HLG Executive Authorization - Continuous Autonomous Execution" (decision
D-23 in the agency decision register). Encoded in `packages/ace/src/authority.ts`. It replaces earlier blanket rules
that required his approval for routine production deployments, code merges and security remediation.

## Standing HLG Autonomous Engineering Approval Policy

Source: Keith's instruction of 2026-12-24. The aim is continuous execution, not continuous requests for permission.

- A routine, low-risk engineering decision (design, naming, refactoring, tests, bug fixes, documentation, merge
  conflicts, which existing tool to use) is made and recorded, not asked about.
- Escalate material business, financial, security, destructive infrastructure and production-risk decisions, with a
  recommendation. Carry on with other work while it waits.
- Never work around a security control, a failing check or a branch rule.
- A change to this policy, or to what an AI is allowed to do, is Keith's to merge.
- Every autonomous decision, validation result, completed item and exception goes in
  [activity-log.jsonl](./activity-log.jsonl), shown on the console's AI Command Center. The file is public: no secrets
  and no detail of an unfixed weakness.

## Delegated (proceeds without asking)

Routine engineering decisions, research, analysis, planning, drafting, code on a branch, testing, review, redeploying a listed staging app, website
maintenance, troubleshooting, monitoring, developing the AI employees, executing approved backlogs.

## Delegated with safeguards

Merge to `main`, routine production deployment within approved scope, security remediation, emergency containment,
reversible configuration change, rollback. These start at once. They finish only when the deliverable states its
`Tests:` and `Rollback:` and a real review by the other provider passes test evidence and security.

## Reserved for Keith

New product build, production database change, destructive production action, financial commitment or any new
expense, purchase, raising a spending limit, external communication, privilege expansion, repository visibility,
pricing and trial terms, material business decisions, accepting a security risk or weakening a control, destructive or
material infrastructure change, high-risk production change, **and anything not listed above**.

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
- A merge still needs a review by the other provider. Until that link is live, a build session merges only on Keith's
  explicit instruction.
- GitHub protects `main` since 2026-12-25: a pull request is required, and deletion and force pushes are blocked. No
  approval is required, so it does not by itself enforce Keith's say over a merge.
- The hub does not yet perform merges or production deployments itself. Today those are done by the build session.
- No alert reaches Keith when something is urgent. Urgent items head the report.
