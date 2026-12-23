# Architecture

```
ChatGPT  <-- packet / ace-reply -->  Keith or inbox/  <-->  packages/ace  <-->  /ace screen (local console)
                                                               |
                               @hl-bos/agency-os: AiProvider, runAi budget reservation, mock, Anthropic client
                               @hl-bos/catalog: product list and readiness
```

## Parts (`packages/ace/src`)

| File           | Job                                                                  |
| -------------- | -------------------------------------------------------------------- |
| `types.ts`     | Records and states                                                   |
| `engine.ts`    | State machine, approvals, messages, review, stop, hash-chained audit |
| `roles.ts`     | Nine roles; provider per role is configurable                        |
| `providers.ts` | OpenAI client, spend limits, running one task                        |
| `bridge.ts`    | Packets and replies                                                  |
| `knowledge.ts` | Versioned knowledge with sources and visibility                      |
| `pipeline.ts`  | Opportunity-to-revenue steps that point to the owning systems        |
| `pilot.ts`     | The HomeHuddle pilot                                                 |
| `dashboard.ts` | The Command Center's numbers, derived from records                   |
| `safety.ts`    | Refuses text that looks like a secret or contact detail              |

## Reused, not rebuilt

Agency OS AI layer and $50 ceiling; Enterprise Catalog; console approval queue, styles and Send to GitHub.

## Not used, and why

- `ai` and `workflows` database schemas (0012, 0013, 0069): the right long-term home, but nothing is applied for
  local use and applying needs approval.
- Vendor agent SDKs: they run tool-using agent loops. ACE only exchanges text and records, so one HTTP call per
  vendor is enough. The `AiProvider` interface is where an SDK adapter would go.

## Deployment

Coolify Dockerfiles exist for some apps; no DigitalOcean configuration is in the repository. ACE adds no
deployable service: the console must never be published.

## Known limits

- One local JSON file. The audit chain shows edits and reordering, not removal of the newest entries or a full rewrite.
- The secret check catches common shapes only.
- The emergency stop stops ACE. It does not stop other AI features in the platform.
- Per-provider limits apply to the vendor; there is no separate limit per role.

## Setup

Double-click `scripts\control-center.bat`, open **AI Command Center**, press **Load the pilot**. For developers:
`pnpm install`, then `pnpm --filter @hl-bos/ace test`.

## Unattended operation

`runCycle` (packages/ace) schedules due employee work, delivers it, runs and cross-reviews what has an API key, and
saves one report a day. `apps/ace-hub` runs it on a timer and serves the same record to AI clients over MCP (one key
per provider) and to Keith (approval and stop page). Work with no API key waits for that provider to connect; nothing
is simulated. Parallel code work uses a suggested branch `ace/<task id>`; the hub itself does not touch Git, and
automatic test-and-correct of code relies on CI plus the review loop, not on the hub.
