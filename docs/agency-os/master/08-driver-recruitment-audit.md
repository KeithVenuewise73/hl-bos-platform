# 08 — HSCS Driver Recruitment: audit and integration plan

_2026-12-19. Read-only audit. Nothing was changed, applied or deployed._

## Finding: the independent recruitment application was not found

Keith's directive refers to "the existing independent recruitment application". I searched for it and **could not identify it**. I will not guess.

| Searched                                                   | Result                                                                                                                                                                                  |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| This repo, `apps/` and `packages/` (main)                  | Nothing that handles employers, requisitions, placements or commissions. `ats-resume-optimizer` and `ats-resume` are **job-seeker** tools (resume matching).                            |
| Branch `claude/hlg-career-platform-xbawba` (PR #108, open) | A **job-seeker subscriber** platform (intake, experience bank, pipeline, practice, LinkedIn). Candidate side only. No employer, requisition, placement or commission concept.           |
| Other branches                                             | `hscs-*` branches are website/commercial; `feat/hscs-tms-fleet-operations-v1` and `dispatchos-*` are fleet/dispatch. None is a recruiting system.                                       |
| Core Supabase (read-only table list)                       | Schema `jobscout`: companies 82, jobs 424, resumes 1, scores 424, applications 0, runs 578, tailorings 1. A job-seeker job-scouting tool. No employer, requisition or placement tables. |

**Conclusion:** the application is either outside this repo and Core (another repository or project), or it does not exist yet. Either way, in-repo code gives no basis for an integration design against a real schema.

## What exists for recruitment inside Agency OS today

- Offer: $2,000 as $500 activation / $1,000 start / $500 after verified 30-day retention, employer-paid, no fee to drivers (`catalog.ts`, `offer-scopes-draft.md`). On a code-enforced legal hold.
- Compliance items 9 and 13 (recruitment advertising, NY employment-agency licensing) apply to recruitment only (`07-compliance-by-service.md`).
- A pipeline for recruitment as a division, with prospects (employers) only.

## Integration plan (design only; boundaries first)

1. **Hard boundary.** Candidate data never enters the Agency database. Agency holds _employers_ (prospects and accounts). The recruitment app holds _candidates_. No shared table, no cross-project foreign key.
2. **Contract between them: counts and ids only.** Agency receives, per requisition: `requisition_id`, employer id, status, milestone dates (activated, started, retained-30). No candidate names, CDL data or contact details cross the line.
3. **Employer opportunity** = an Agency company with the recruitment division claim and an open need. **Requisition** = created in the recruitment app, referenced by id in Agency.
4. **Placements and retention** drive the three billing milestones; the milestone event, not candidate data, is what Agency records.
5. **Recruiter commissions:** a calculation over milestone events only, produced as a report for a person to approve. No payouts from code.
6. **Gate:** nothing live until a reviewer clears items 9 and 13 and the legal hold is lifted by a reviewed change.

## What I need from Keith (one item)

Where the recruitment application lives: its repository name or its Supabase project. With that I can complete a real audit (schema, privacy controls, existing workflows) read-only. Until then this document is a boundary design, not an audit of working software.
