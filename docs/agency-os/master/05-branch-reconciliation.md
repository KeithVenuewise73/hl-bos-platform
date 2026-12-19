# Branch and pull-request reconciliation

2026-12-19. Source: `gh api repos/KeithVenuewise73/hl-bos-platform/pulls` (open and closed), `git branch -r`, `git log origin/main..HEAD`. The repository has 152 remote branches. Only Agency-related ones are listed. **I read PR titles and merge state; I did not audit the content of branches marked "not audited".** Nothing here was merged, closed or deleted.

## Merged into `main` — already the Agency's foundation

| PR                | Branch                                             | What                                                                                                     |
| ----------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| #190              | `claude/clever-lamport-g4ujsm`                     | HLG Agency commercial readiness; contains migrations 0062–0068 and the Agency engine (merged 2026-12-17) |
| #92               | `feat/professional-services-scale-foundation`      | HLG Phase 3A: professional services, business profiles, internal drafts                                  |
| #91               | `feat/instant-site-builder-phase-2`                | One-page demo sites from a presence record — reusable for the **Website $995** offer                     |
| #90               | `feat/presence-scanner-phase-1`                    | Find, score and qualify local-business presence — reusable for **R&D scoring**                           |
| #181, #185        | `claude/happy-mccarthy-klalra`                     | Venture Studio open-source and market-niche discovery (not prospect data)                                |
| #51–#56           | `claude/hlvs-*`                                    | HLVS discovery matrix and ingest tooling                                                                 |
| #39, #41, #44–#46 | `claude/hscs-*`                                    | HSCS commercial baseline and website (homepage, services, industries, preview)                           |
| #28, #30–#33, #42 | `btdi`, `btic`, `herman-legacy-*`, `bti-venuewise` | Herman Legacy Digital intake, BTIC, Venuewise analysis                                                   |

## Open, this programme

| PR   | Branch                        | Status                                                                                                                                                                                           | Action                                                             |
| ---- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| #191 | `claude/amazing-gates-y1ceqb` | 15 commits ahead of `main`; all CI checks passing at `5c0d115`; contains protocol, directive audit, milestones 1–2, history-repair record, option C evidence, migration 0069, this master folder | Keith's approval to merge. Master session continues on this branch |

## Open, not merged — decide, do not merge wholesale

| PR                  | Branch                                                                                        | Title (as given)                                                                             | Relation to the Agency                                     | Recommendation                                                       |
| ------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------- |
| #115                | `claude/hlg-growth-intelligence-phase5`                                                       | Revenue Center in HL-BOS: internal-pilot release candidate (proposed migration, not applied) | **Professional Revenue Center — keep separate**            | Leave alone. No shared tables, keys or data                          |
| (branch)            | `claude/hlg-revenue-center-supabase-jeq433`                                                   | Revenue Center Supabase handoff, 3 commits; reports 850 prospects in `service-pool.json`     | **PRC lineage — keep separate**; the 850 are not the 1,011 | Do not import without Keith deciding (register D-12)                 |
| #93                 | `feat/premium-professional-sites-phase-3b`                                                    | HLG Phase 3B: premium business sites and drafts                                              | Website offer ($995) and managed presence ($199/mo)        | Not audited. Audit before reuse (backlog B-14)                       |
| #119                | `claude/hlg-visual-review`                                                                    | Visual website review in a real browser                                                      | QA for website offers                                      | Not audited. Candidate for the QA step of the demo                   |
| #103                | `claude/hld-inquiry-delivery`                                                                 | HLD: "received" only when inquiry delivered; agency copy                                     | Inquiry intake honesty                                     | Not audited                                                          |
| #43, #34, #37       | `hld-transformation-pipeline`, `btic-executive-intelligence`, `herman-legacy-intake-pipeline` | HLD transformation pipeline, BTIC intelligence, transformation report                        | Herman Legacy Digital division                             | Not audited; older (Aug 2026). Review when the HLD division is built |
| #27                 | `claude/hld-operating-model`                                                                  | Herman Legacy Digital Operating Model V1 (Operations + R&D)                                  | Source of R&D role thinking                                | Read when designing R&D (backlog B-04)                               |
| #112                | `feat/hscs-tms-fleet-operations-v1`                                                           | HLG TMS Release 1 prototype + recovered production fleet backend                             | HSCS operations product, not Agency                        | Out of scope for the Agency                                          |
| #108                | `claude/hlg-career-platform-xbawba`                                                           | HLG Career Platform on the ATS app                                                           | Recruitment product — **independent by directive**         | Keep separate                                                        |
| #114, #116          | `feat/salonos-v1`, `pr114-mock-delivery-guard`                                                | SalonOS backend; mock transport guard                                                        | Customer-facing product                                    | Keep separate                                                        |
| #113                | `recovery/hlbos-production-2026-11`                                                           | Recovery of HL-BOS Core schema and edge functions (2026-11-04)                               | Explains repo-vs-Core drift (`dma_*`, `hlvs_*` series)     | Read before resolving lineage drift (backlog B-12)                   |
| #23, #24, #26       | `hlvs-v2-*`                                                                                   | HLVS v2 plan and opportunity pipeline                                                        | Software Factory                                           | Reuse for the demo's build step; audit first                         |
| #82, #100, #61, #29 | JerseySort, GPU page, launcher, Venuewise preview                                             | Other products and tools                                                                     | Not Agency                                                 | Out of scope                                                         |
| #3–#7, #84–#89      | dependabot                                                                                    | Dependency bumps                                                                             | Not Agency. TypeScript pin policy applies                  | Out of scope                                                         |

## Supabase branches (hosted)

| Branch               | State                                | Action                                                            |
| -------------------- | ------------------------------------ | ----------------------------------------------------------------- |
| `agency-os-core`     | Failed; untouched                    | Investigate only when Keith says; do not delete or modify         |
| `hlbos-m1-portfolio` | Active, about 665 rows, 8 auth users | Retain until Keith confirms HSCS-GLP does not depend on it (D-10) |
| `agency-rehearsal-2` | Deleted 2026-12-19                   | Approved temporary branch; cost about two cents                   |

## What this means for "no duplicated work"

- The Agency engine, schema 0062–0068, import contract and catalog **already exist in `main`**. Nothing is rebuilt.
- Presence Scanner (#90) and Instant Site Builder (#91) are merged and are the first things to reuse for prospect scoring and the Website offer.
- No open Agency-related branch is a competing build of the same thing; the open ones are separate products, PRC, or unaudited older work.
