# Current state — 2026-12-23

| Capability                                                                       | State                                                                            |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Messages, tasks, states, dependencies, retries, duplicate prevention, escalation | Coded, tested                                                                    |
| CEO approval gate, emergency stop, audit history                                 | Coded, tested                                                                    |
| Independent review by the other provider, 2 revision rounds                      | Coded, tested                                                                    |
| Spend limits (monthly, per provider, per task, daily calls)                      | Coded, tested with fake providers; no paid call ever made                        |
| Unattended worker: delivery, execution, review, morning report, restart recovery | Coded, tested                                                                    |
| Cloud hub (`apps/ace-hub`): MCP connections, CEO page, container                 | Coded; tested locally with MCP test clients and in a container; **not deployed** |
| Live ChatGPT or Claude connection                                                | **None yet**                                                                     |
| Ten AI employees on one framework; BDM switched on                               | Coded, tested; no AI has done their work yet                                     |
| BDM daily brief from Agency records (console)                                    | Coded, tested; shows nothing until the Agency holds companies                    |
| Restricted Coolify access (listed staging apps: status, logs, redeploy)          | Coded, tested against a stand-in; **never run against Coolify**                  |
| DigitalOcean access                                                              | **None**: the connector needs re-authorization                                   |
| OpenAI Agents SDK, Claude Agent SDK adapters                                     | Not built                                                                        |
| AI Command Center (`/ace`)                                                       | Coded, tested in a browser                                                       |
| Database persistence                                                             | Not built (one file per machine; no migration)                                   |
| Deployed / in production                                                         | Nothing                                                                          |

The console runs only on the computer it is started on. The layout fits a phone, but a phone cannot reach it.

The console and the hub keep separate records; showing the hub's record in the console is not built.

Correction: the pilot said it had not re-tested whether anonymous visitors can read HomeHuddle family records. The
database access rules have since been read: the family tables are not open to anonymous reads. Server-side findings
from that review are reported to Keith directly, not written in this public repository.
