# 87 — HL-BTI intelligence infrastructure: audit and reuse decision

Read-only audit by file inspection (no tests were run for this audit; "tested" means test files exist). Paths are from the repository root.

## What exists

| Component                                                  | What it does                                                                                                                                                                                  | Standalone or wired                                | Maturity          |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ----------------- |
| `packages/bti-engine` (about 3,300 lines)                  | 14-domain scoring; an "analyst" that turns a business description into findings and proposal lines; a 12-part consulting report                                                               | Pure functions, no storage                         | Working, tested   |
| `packages/bte-pipeline` (about 2,100 lines)                | Intake, then website evidence, then analysis, then a versioned draft report with a 12-state machine; its confidence mapping uses the same verified / inferred vocabulary as the agency engine | Injected adapters; tables in migrations 0027, 0031 | Working, tested   |
| `packages/bti-cycle`                                       | Reasoning spine (goal, discovery, evidence, constraint, opportunity, design, measurement) with a ledger                                                                                       | Pure                                               | Working, tested   |
| `packages/transformation-intelligence` (about 5,200 lines) | HL-BTI v2 composition: executive recommendations, impact, approvals; also CRM and campaign modules                                                                                            | Pure                                               | Working, tested   |
| `packages/presence-scanner` (about 8,700 lines)            | Finds local businesses, scans their website safely, scores an opportunity, de-duplicates                                                                                                      | Via a repository interface                         | Working, tested   |
| `supabase/migrations` 0020, 0022 (`discovery.*` schema)    | A reusable business discovery engine: profiles, evidence, assessments, scores, recommendations, website scans                                                                                 | Wired to a database schema                         | Working           |
| `packages/venture-studio`, `bti-venuewise`, `apps/hl-bti*` | HL's own product-idea discovery; a single case study; a thin app shell and a demo                                                                                                             | Mixed                                              | Not relevant here |

**Not found:** a competitive-intelligence engine. The word appears only incidentally.

## Reuse matrix

| Target capability                     | Existing component                                                            | What the agency engine does today                        | Decision                                                |
| ------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------- |
| Business discovery                    | `discovery.*` schema, bte-pipeline evidence                                   | `discovery.ts` import contract                           | Keep the contract; map to `discovery.evidence` later    |
| Company research                      | presence-scanner website scan, bti-engine `analyst/extract`                   | `research.ts` `collectWebsite` (inferred facts only)     | **Reuse their extraction when research is deepened**    |
| Operational assessments               | bti-engine scoring and `analyzeBusiness`                                      | Not built                                                | Reuse directly                                          |
| Commercial opportunity identification | presence-scanner `scoreOpportunity`                                           | `scoreCompany` plus structured opportunity values        | **Two scorers exist. Choose one home before scale.**    |
| Digital transformation assessments    | bti-engine consulting, transformation-intelligence, discovery maturity scores | Not built                                                | Reuse directly                                          |
| Product and service recommendations   | transformation-intelligence recommendations                                   | `services.ts` rules plus AI check                        | **Overlap.** Map the two catalogs; do not grow a third. |
| Competitive intelligence              | none                                                                          | Not built                                                | Genuinely new work                                      |
| Prospect qualification                | presence-scanner `qualify`                                                    | `score.ts` (seven weights, eligibility, confidence)      | Same overlap as above                                   |
| Conversation preparation              | none                                                                          | `playbook.ts` talking points and meeting brief; AI notes | Keep; this is new                                       |

## Decision

- No new CRM or intelligence engine was created in this phase. All new code sits in `packages/agency-os`, which holds the commercial workflow (pipeline, approvals, suppression, revenue). That workflow does not exist in the BTI packages.
- **Not yet done, and recommended next:** replace `collectWebsite` with presence-scanner's website scan, and call `bti-engine`'s `analyzeBusiness` for operational findings, feeding the results in as inferred facts. I did not wire them in because it needs a decision on which scorer is authoritative (below), and this phase's budget went to the commercial workflow.
- **Decision for the owner:** presence-scanner's opportunity score and the agency qualification score answer similar questions. Keeping both will confuse rankings. I recommend the agency score is the single commercial ranking and presence-scanner contributes evidence, not a competing number.
- The two service catalogs differ (engine ids such as `digital_automation` versus database offering keys such as `ai_automation_setup`). A mapping is needed; the parity test records this as a known divergence.
