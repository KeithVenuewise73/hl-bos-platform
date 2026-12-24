# Existing HLG software: what is closest to sellable

Dated 2026-12-23 (UTC). Based on source code and tests run in this cloud copy.

**What "verified" means here:** the automated tests passed. No app was opened in a browser, no live website was scanned, no deployed service or database was checked, and nothing was tried on Keith's Windows computer. "Sellable" means HLG could charge a first customer, mostly by doing the work for them. **None of these has checkout, billing or approved customer terms.**

The HomeHuddle family calendar is handled separately and is not covered.

## Everything checked

| Item                                              | Where                                                            | Tests run                         | Verdict                                                                                                          |
| ------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Website assessment (lead scanner)                 | `packages/presence-scanner`                                      | 143 passed                        | **Top 5 (#1)**                                                                                                   |
| Website builder                                   | `packages/site-builder`                                          | 66 passed                         | **Top 5 (#1)**                                                                                                   |
| Console screens for the two above                 | `apps/control-center` (presence, demo, phase3a)                  | 42 passed                         | Part of #1                                                                                                       |
| Discovery website worker                          | `supabase/functions/discovery-website-worker`                    | Not run                           | Cloud worker; deployment not checked                                                                             |
| Sports photo sorting and team galleries           | `packages/jersey-sort`, `apps/jersey-sort`                       | 97 + 66 passed                    | **Top 5 (#2)**                                                                                                   |
| Game video (two cameras, highlights)              | `packages/game-cut`, `apps/game-cut`                             | 70 + 66 passed, 1 skipped         | **Top 5 (#3)**                                                                                                   |
| ATS resume optimizer                              | `packages/ats-resume`, `apps/ats-resume-optimizer`               | 76 + 44 passed                    | **Top 5 (#4)**                                                                                                   |
| DateSort (photos grouped by day)                  | `packages/date-sort`, `apps/date-sort`                           | 199 + 165 passed, 1 skipped       | **Top 5 (#5)**                                                                                                   |
| Hype video                                        | `packages/hype-video`, `apps/hype-video`                         | 100 + 18 passed                   | Add-on to #3                                                                                                     |
| SceneFlow                                         | `packages/sceneflow`, `apps/sceneflow`                           | 270 + 99 passed                   | Well tested; no clear buyer established in this review                                                           |
| HighlightAI Football                              | `packages/highlight-football`, `apps/highlightai-football`       | 307 passed (two folders together) | Needs a video-analysis worker (`services/highlight-cv`, its tests not run) and models. Not near sale             |
| Hockey / BTI (business transformation assessment) | `apps/hl-bti`, `apps/hl-bti-alpha`, `packages/bti-*`             | 77 passed                         | Alpha is a demo of the assessment flow with blank pricing. No hockey product was identified in the code searched |
| Agency system, including driver recruitment       | `packages/agency-os`                                             | 151 passed, 21 skipped            | **Driver recruitment is on legal hold in code** (below)                                                          |
| Social publishing                                 | `supabase/functions/social-publish-worker`; JerseySort Instagram | Worker not run                    | JerseySort makes a post pack and does not post it                                                                |
| AI receptionist                                   | `ai_receptionist` entry in a catalog                             | None                              | Idea only; no call-answering code found                                                                          |
| Lead recovery, review reminder                    | Keyword search of source                                         | None                              | No working product found                                                                                         |
| Route assessment, facility management             | Capability names; `homehuddle/facilityhuddle` pages              | None                              | No working product found                                                                                         |
| Healthcare assessment                             | An industry category only                                        | None                              | Not built                                                                                                        |
| Business / AI readiness assessment                | `packages/bti-engine`                                            | In BTI count                      | A score inside BTI, not a separate product                                                                       |
| HSCS operations assessment                        | Offer in `packages/agency-os/src/catalog.ts`                     | In agency count                   | A consulting service with a planning price ($495), not software                                                  |
| JobScout                                          | `hl-jobscout`                                                    | Not run                           | Built for one person's job search; not reviewed as a product                                                     |

**Legal hold.** `packages/agency-os/src/catalog.ts` blocks the driver placement offer: "New York employment-agency licensing has not been resolved for this model (legal checklist items 9 and 13). Do not activate recruitment until counsel clears it." Approval throws an error while the hold is set. Nothing should be sold here until counsel clears it.

Test command for each row: `pnpm vitest run <folder>`.

---

## 1. Website check-up and small business website

**What it is.** HLG finds local businesses with a weak web presence, shows each one a scored report, then builds and hosts a site of up to 5 pages.

**Verified working (tests, not live use).**

- Market scan, de-duplication, scoring and ranking: `packages/presence-scanner/src/pipeline.ts`, `score.ts`.
- Homepage inspection that obeys robots.txt: `website.ts`.
- Printable lead summary and CSV: `export.ts`.
- Draft site, edit, approve, ZIP with checklist: `packages/site-builder/src/builder.ts`, `export.ts`.
- Screens in the console under `apps/control-center/src/app/presence` and `profiles`.
- Results: 143 + 66 + 42 tests passed.

**Missing to sell.** One live scan and one real draft reviewed by Keith. Approved price and terms (ownership, cancellation, revisions). A way to host and put a customer site live, since the code produces a ZIP and the compliance list says nothing is hosted today. A way to get paid. Rules for outreach.

**Estimated days to first sale (estimate):** 3 to 7 working days of engineering and setup. Closing a customer and counsel review are extra and unknown.

**Customers.** Local trades, restaurants and professional offices. **Pain points.** No site, a broken or old site, or only a social page; no time to fix it.

**Proposed pricing (proposed, not approved).** Check-up free as a sales opener; $995 build plus $49 a month hosting; managed presence $199 a month. These are the planning prices already in the agency catalog.

**Competitor pricing.** As reported by web search; pages were not opened individually.

- 5-page site for $900: [NextUpStudioATX](https://dribbble.com/NextUpStudioATX/services)
- Template 5-page build about $2,500; bundled plans $99 and $199 a month: [Redefine Web](https://redefineweb.com/blog/proven-affordable-website-packages-for-small-businesses/)
- Website and UX audit from $350: [Contra listing](https://contra.com/s/Mre2cXNW-website-audit-and-ux-review-for-small-businesses)

**External costs.** Google Places is optional (businesses can be imported instead). A code comment dated 2026-10-14 records $35 per 1,000 requests after 1,000 free a month (`places.ts`); re-check before use. Domain and hosting costs not priced.

**Risks.** Crowded, cheap market. Each site needs human review. Google's limits on storing Places data. Outreach law.

**Readiness.** Closest of everything checked. Ready for a supervised trial, not yet for a paying customer.

**CEO decision:** Do you approve offering this at $995 plus $49 a month to a first group of local businesses, once terms are reviewed?

---

## 2. Team photo sorting and private team galleries

**What it is.** A photographer or team uploads game photos; they are filed by jersey number and published to a password-protected gallery.

**Verified working.** Accounts, upload, number galleries, review, search, ZIP download: `apps/jersey-sort`. Number reading: `packages/jersey-sort`. Publishing: `apps/jersey-sort/src/lib/online-core.ts` with `supabase/functions/_shared/gallery/core.ts` (the tests publish against the real handler, without a network). Results: 97 + 66 tests passed.

**Missing to sell.** Confirmation that the online gallery service is live on 5starsportsmedia.com. Accuracy measured on real game photos. Payment. Parent consent, privacy and takedown terms for photos of children. The sorting app runs on one computer only, so this sells as a service HLG performs.

**Estimated days to sell (estimate):** 5 to 10 working days as a done-for-you service.

**Customers.** Youth teams, clubs, leagues, event photographers. **Pain points.** Parents scroll hundreds of photos to find their child; sorting by hand takes hours.

**Proposed pricing (proposed).** $99 per game sorted with a gallery, or $399 per team per season.

**Competitor pricing** (from search summaries).

- AI photo tagging $0.02 per photo: [9Pic](https://9pic.ai/pricing/)
- Client galleries about $8 to $40 a month, billed yearly (a competitor's breakdown): [Pixpa on Pixieset](https://www.pixpa.com/blog/pixieset-pricing)
- Per participant EUR 1.50 to 2.20: [Sportpxl](https://sportpxl.com/?p=8301)

**External costs.** Claude vision per photo (cost not measured) or free local OCR, which the app itself says misses many numbers. Gallery storage and bandwidth (not priced).

**Risks.** Children's images. Real-world reading accuracy unknown. Publisher key and data live on one computer.

**Readiness.** Software tested; live service and accuracy unverified.

**CEO decision:** Will you name one team for a free trial game, with parent consent?

---

## 3. Game video service (two cameras and highlights)

**What it is.** HLG turns two whole-game recordings into one broadcast-style video, or cuts highlights from a list of times. Hype video can be an add-on.

**Verified working.** `packages/game-cut`, `apps/game-cut`. ffmpeg is installed here and the end-to-end tests with real video processing are not skipped. Results: 70 passed; 66 passed, 1 skipped. Hype video: 100 + 18 passed.

**Missing to sell.** A trial on a real full game on Keith's computer, with timing. Delivery method for large files. Price, turnaround promise, footage rights and terms. Payment.

**Estimated days to sell (estimate):** 3 to 8 working days.

**Customers.** Families, youth hockey and other teams that record games. **Pain points.** Hours of raw footage nobody edits.

**Proposed pricing (proposed).** $75 per edited game; $150 per athlete highlight reel.

**Competitor pricing.**

- $50 per hour of highlight editing, $150 for a listed 2 to 3 minute reel: [Perfect Soccer Skills](https://www.perfectsoccerskills.com/products/highlight-tape-editing-services)
- A published price for a two-camera full-game edit was not found.

**External costs.** ffmpeg is free. Storage, delivery and licensed music not priced.

**Risks.** Labour and computer time per order. Picture quality of automatic camera choice unjudged. Music rights and footage of minors.

**Readiness.** Software tested; no real customer game verified.

**CEO decision:** Will you supply one real two-camera game and judge the result?

---

## 4. Resume tailoring (ATS optimizer)

**What it is.** Matches a job posting against a person's real experience and produces a resume where each claim traces to a source fact.

**Verified working.** Parsing, matching, scoring, claim checking and DOCX/PDF export: `packages/ats-resume/src`. App screens and access gate: `apps/ats-resume-optimizer/src`. Results: 76 + 44 tests passed.

**Missing to sell.** As a service: intake, consent, price, payment. As self-serve software: public sign-up (no sign-up screen was found), billing, a connected and verified database, deployment and privacy terms. The app's README says its database schema has not been applied to any project.

**Estimated days (estimate):** 3 to 5 working days as a done-for-you service; 20 or more as self-serve software.

**Customers.** Job seekers, including drivers and managers. **Pain points.** Resumes filtered out; AI tools that invent experience.

**Proposed pricing (proposed).** $49 per tailored resume done for them. A later subscription would need to be at or below about $29 a month.

**Competitor pricing.**

- Jobscan about $49.95 a month: [Resumly review](https://resumly.ai/answers/is-jobscan-worth-it)
- Teal+ $29 a month: [ToolRadar](https://toolradar.com/tools/teal-hq/pricing)
- Rezi $29 a month or $149 once: [ToolRadar](https://toolradar.com/tools/rezi/pricing)

**External costs.** Works without an AI key; Claude is optional and its cost per resume is not measured.

**Risks.** Very crowded market. Sensitive personal data. Do not promise interviews. Do not bundle with driver placement while that hold stands.

**Readiness.** Engine tested; not a public product.

**CEO decision:** Sell it as a done-for-you service now, or leave it for internal use?

---

## 5. DateSort (photo organizer for photographers)

**What it is.** Reads loose camera photos and groups them by the day taken, ready to become event folders.

**Verified working.** `packages/date-sort`, `apps/date-sort`. Results: 199 passed; 165 passed, 1 skipped.

**Missing to sell.** A standalone installer (today it starts from the HL-BOS folder and updates from GitHub), licensing, payment, code signing, support and terms. A check on a clean Windows computer.

**Estimated days to sell (estimate):** 15 to 30 working days.

**Customers.** Sports and event photographers, families with large card dumps. **Pain points.** Thousands of unsorted files.

**Proposed pricing (proposed).** $29 one-time.

**Competitor pricing.** No directly comparable published price was researched, so the proposed price is untested.

**External costs.** Code signing and distribution (not priced). Claude only for optional sport suggestions.

**Risks.** Free tools and photo apps may already cover the need. Support burden on customer computers. It handles people's only copies of photos.

**Readiness.** Well tested for HLG's own use; furthest of the five from sale.

**CEO decision:** Keep it as an internal tool that supports #2, or fund packaging it?

---

## Recommended order

1. Website check-up and build (#1).
2. One game trial that covers both photos (#2) and video (#3), since both need the same team.
3. Hold #4 and #5 until #1 has a paying customer.
