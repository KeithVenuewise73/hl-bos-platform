# Venture Studio and Software Factory: the connected lifecycle

Branch `claude/nifty-planck-46epaj`. Date 2026-12-23. Code: `packages/venture-studio/src/lifecycle/`.
Console: **Ventures** on the home page. It runs shortly after the console starts and every six hours while open.

## Where each stage stands

| Stage                              | Before                                                  | Deficiency                                     | Correction                                                                                               | Evidence                                                          | Still open                                                                                                                                                          |
| ---------------------------------- | ------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Discovery: commercial and consumer | None                                                    | GitHub and npm only                            | 166 researched records with source links in `.hlbos/commercial/`, validated and de-duplicated            | `evidence/RUN.md`                                                 | Built from web-search summaries. No page was opened, so prices are **not page-verified**. New commercial records are added by research, not collected automatically |
| Discovery: technical               | GitHub, npm                                             | GitLab, PyPI, Docker Hub, Hugging Face missing | Four connectors, run weekly by the console                                                               | `.hlbos/discovery-archive/technical-2026-12-23.json`: 162 records | Unscored and often irrelevant. PyPI cannot search                                                                                                                   |
| Grading                            | Popularity and suitability; evaluation empty in the app | No four grades                                 | Quality, fit, feasibility, commercial, each with coverage and confidence                                 | Prospectuses                                                      | Commercial scores look generous; no market-size or acquisition-cost data                                                                                            |
| Capability reconciliation          | Keyword matching                                        | Did not check code exists                      | A capability counts only if its files are on disk                                                        | Prospectus "Technical build report"                               | The feature map is maintained by hand                                                                                                                               |
| Prospectus                         | Did not exist                                           | -                                              | Generated for 11 opportunities                                                                           | `evidence/prospectuses/`                                          | Effort, price and scenarios are estimates. The 11 opportunity definitions are engineering judgement                                                                 |
| CEO decision                       | Recorded, led nowhere                                   | No handoff                                     | Five choices on the prospectus page; bound to the exact version; no duplicate builds                     | `lifecycle.test.ts`                                               | Console has no sign-in (local machine only)                                                                                                                         |
| Factory                            | Inert worker, `executable: false`                       | No development happened                        | Writes source to a repository branch, runs real tests, security scan, commit; resumes after interruption | `evidence/RUN.md`                                                 | **Builds record-keeping services only, with no screens.** Anything else ends "needs development" and is never released. No AI coding agent is connected             |
| Catalog                            | Hand-edited code                                        | No registration                                | Released builds are upserted into `factory-products.json`                                                | Test fixture registered in a nonproduction file                   | Writing the real file leaves a change for you to send to GitHub                                                                                                     |
| Agency                             | Fixed offer list                                        | No software offers                             | Provisional offer, ten draft sales documents, pipeline entries for matching companies                    | `lifecycle.test.ts` (test company)                                | No real prospects were matched here; nothing is sent; drafts are templates                                                                                          |
| Revenue                            | Contracted, earned, received                            | No invoiced, costs or product profit           | Invoiced, expenses, churn, per-product financials                                                        | `lifecycle.test.ts`                                               | No console screen for per-product financials. Storefront sales do not feed it yet                                                                                   |
| Storefront                         | None                                                    | -                                              | `/store` in Herman Legacy Digital, HomeHuddle listed, test purchase and cancel                           | `evidence/storefront/`                                            | Test payment only, records held in memory                                                                                                                           |
| Database persistence               | Files                                                   | -                                              | Migration 0070 and repository class                                                                      | 1645 local database assertions, 0 failing                         | **Not applied anywhere** and the console still uses files                                                                                                           |

## What the grades say today

Qualified **with conditions** (competitor quality is not fully observable): small-fleet shop and DVIR log, youth team
hub, rink and facility booking, family organizer (HomeHuddle), athlete development tracker. Nothing qualifies
unconditionally.

Ready-within-seven-days candidates by estimate: family organizer (4-7 days), qualified with conditions. Savings goals,
guided journal and goals/habits are also 4-7 days but do **not** qualify, mainly on low HLG strategic fit.

The directive asked for ten qualified consumer opportunities. The evidence supports two (family organizer, athlete
tracker), so that is what is reported.

## HomeHuddle

Not available for purchase. Before it can be: verify the checkout function (its source is in no repository), settle one
price ($4.95 and $4.99 both appear), one founder limit (live copy says 150 families; directive says 100) and one trial
length (14 and 30 days both appear), enforce the founder cap in the database, retire the old root login page (it cannot
work under current access rules) and remove the PIN written into the admin pages. Read-only checks of the live access
policies show anonymous visitors cannot read family records, so these are not a known data leak. HomeHuddle's own
repository was not changed.

## Known limits of the Factory gate

The database protects decisions from alteration, but a user with manage permission could edit other parts of the
stored document. The Factory re-computes the prospectus reference and refuses a build if it was altered.

## Pages read directly (added after network access was granted)

On 2026-12-23 the Software Advice and Capterra fleet listings and Samsara's pricing page loaded; G2 refused automated
requests and was left alone. Nine researched fleet products are named on each listing, and their records now cite it.
Product prices were **not** re-matched page by page, so they remain unverified. Software Advice's page states, from its
own advisor calls, a flat monthly price median near $170 (typical $50-300) and a one-time setup median of $1,000.
The console still does not collect from these sites by itself.
