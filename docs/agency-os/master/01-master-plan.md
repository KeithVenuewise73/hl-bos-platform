# Agency master plan

Version 1 · 2026-12-19 · Basis: PR #191 at `5c0d115` (all CI checks passing), the Milestone 2 report, the 2026-12-18 Master Consolidation Directive, and the priority order Keith gave on 2026-12-19. (Keith reports that ChatGPT independently reviewed these; the review text itself was not provided to this session and is not reflected here.)

## 1. What we are building

One HLG AI Agency: a human-supervised company with AI employees, selling services across several divisions, run from one platform (HL-BOS) and one console (Control Center). Customer-facing software products, sensitive recruitment records and the Professional Revenue Center (PRC) stay independent of the Agency CRM.

## 2. Where we actually are (one paragraph)

The Agency has a **tested engine and console that run locally**, a database design (migrations 0062–0068) that is **merged to `main` but not applied to Core**, a $50/month AI budget guard (engine path coded and tested; database path = migration 0069, **written, not applied**), a provisional catalog of nine offers, a 22-item legal matrix with **no legal reviewer**, and a design for seven AI employees with **no runtime**. It has sent nothing, deployed nothing, and earned nothing. The 1,011 discovery records have **not been supplied** and exist nowhere I can read. Detail and evidence: [02-status-tracker.md](02-status-tracker.md).

## 3. Priority order (set by Keith, 2026-12-19)

1. **R&D agent runtime** — the foundation every AI employee needs: agent registry, task queue, run log, approval inbox, per-agent budget.
2. **Prospect intelligence** — R&D employee producing dossiers with verified / inferred / unknown labels and provenance.
3. **Import of the existing 1,011 discovery records** — check-only, dedupe, provenance, isolated rehearsal first. **Blocked until the export is supplied.**
4. **Sales & Marketing** — drafts and simulated campaigns only, behind owner approval gates. Quality & Compliance gates must exist before any Sales output reaches the approval inbox.
5. Then: Solutions Architect, Quality & Compliance (built early as the gate), Development Engineer, Client Success & Revenue Ops, Chief of Staff, per the design in `docs/architecture/91-ai-employees-design.md`.

This order is for the **autonomous Agency**. It is deliberately not the order for earning the first dollar — see section 5.

## 4. Gates that never move

No agent, at any autonomy level, may: send an external message, collect or move money, sign or publish, merge or deploy, apply a migration, or exceed its budget. Those stay with a person and are enforced in code and database permissions, not by instruction.

Approvals required, each separately and explicitly (none currently granted for anything below):

| Action                                                            | Who approves                                                                   |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Apply any migration (0062–0069) to Core or anywhere               | Keith                                                                          |
| Deploy the console, an edge function or any site                  | Keith                                                                          |
| Enable live AI / store provider credentials                       | Keith (credential), budget cap $50/month                                       |
| Any outreach to a real person                                     | Keith **and** the legal reviewer clearing the matrix items that block outreach |
| Any DNS change (SPF / DMARC)                                      | Keith, after seeing exact records and the report mailbox                       |
| Any new recurring cost or spend above approved caps               | Keith                                                                          |
| Delete or alter `hlbos-m1-portfolio` or `agency-os-core` branches | Keith (both left untouched)                                                    |

## 5. Shortest safe path to real revenue

Two paths, kept apart on purpose.

### Path A — manual, human-delivered first sale (the shortest)

Goal: one paid **HSCS Operations Assessment ($495)**, sold and delivered by people, using the platform only as a notebook.

| Step | What happens                                                                                                                                                                                       | Needs                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| 1    | Keith names a legal reviewer (or tells me to prepare a counsel brief for the minimum set)                                                                                                          | **Keith decision.** Gates everything customer-facing         |
| 2    | Counsel clears the minimum matrix items for a paid one-off: **10** terms and refunds, **19** assessment wording (not legal/safety advice), **16** sales tax; plus **1, 2, 8** if any email is sent | Legal reviewer (not appointed)                               |
| 3    | Keith picks 5–10 people he already has a relationship with (warm contacts, inbound) and speaks to them himself                                                                                     | Keith. No cold outreach, no automation, no AI sending        |
| 4    | Scope and terms from `docs/agency-os/offer-scopes-draft.md`, finalised by counsel; payment in full before work, by whatever invoicing or payment method Keith already uses                         | Keith decision on collection method. **No new paid service** |
| 5    | A person produces the assessment using the research playbook (`research.ts`, `playbook.ts`) and the draft scope; Keith reviews before delivery                                                     | Real work by people. Live AI stays off                       |
| 6    | Result recorded in the console by hand (local only)                                                                                                                                                | Nothing new built                                            |

What this path does **not** need: any migration applied, any deployment, any AI credential, the 1,011 records, DNS changes, or any agent runtime. What it **does** need is a legal reviewer, a collection method, and Keith's relationships.

Honest limits: there is **no data yet** on whether anyone will pay $495. The 8–10 week figure in doc 92 was for the platform-assisted route; Path A could be days to a few weeks, dominated by how fast counsel responds and whether warm contacts exist. These are estimates, not commitments. Whether a 1:1 email to a known business contact falls inside the CAN-SPAM / state-rule items is a **question for counsel**, not something I can decide.

### Path B — autonomous Agency launch (long term)

Runtime → R&D employee on real data → import rehearsal of the 1,011 → Quality & Compliance gate → Sales & Marketing (drafts, then simulated campaigns) → approval-gated human-sent pilot to 10–25 reviewed prospects → measured evidence → autonomy ladder L1 → L2 (20 evaluated assignments, 95% accuracy, 90% acceptance, complete audit, zero serious violations, owner approval). Needs: migrations applied (approval), deployed signed-in console (approval), credentials (approval), legal reviewer clearance of the OUTREACH-blocking items, DNS fixes (approval). Earliest realistic timeline is measured in months.

Path A feeds Path B: the first real assessment is the first real data about price, fit and what R&D should look for.

## 6. Reconciliation rules (no duplicated work)

- Everything already built stays. Agency engine, console pages, import contract, catalog, compliance matrix, AI budget, 0062–0069 are extended, never rebuilt.
- Other branches are reviewed in [05-branch-reconciliation.md](05-branch-reconciliation.md). Reuse is by reading and porting a specific, named piece with approval — never by merging a stale branch wholesale.
- Reusable platform pieces for the runtime (documented in doc 91, not yet re-verified in Core): `ai-gateway` edge function, `ai.*`, `workflows.*`, `events`, `identity.has_permission`, `audit.emit`.

## 7. Cadence

After every meaningful task: update the tracker, backlog and decision register in this folder, and add a dated 17-section report to `docs/handoff/`. CI results are read from the check list, not assumed.
