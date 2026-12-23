# Product prospectus: Athlete development tracker

Generated 2026-12-23 · reference `48752d585c88818b` · Tier 3: 8-14 days

## Executive recommendation

**COMPLETE EXISTING** — qualified WITH CONDITIONS.

| Grade                               | Result                                            |
| ----------------------------------- | ------------------------------------------------- |
| Software quality (the market's bar) | 28/100 (30% evidence, low confidence, INCOMPLETE) |
| HLG strategic fit                   | 76/100 (100% evidence, medium confidence)         |
| Development feasibility             | 60/100 (100% evidence, low confidence)            |
| Commercial potential                | 90/100 (90% evidence, low confidence)             |

- HLG already has AthleteHuddle; finishing it is cheaper than starting over.
- Grades: quality bar 28, fit 76, feasibility 60, commercial 90.

**Conditions**

- Software quality is only 30% evidenced: try the three leading competitors by hand before spending more than a pilot.

## Product intelligence

- **Concept:** A youth athlete's goals, training and progress, shared with the family.
- **Business problem:** Development is forgotten between seasons.

| Competitor    | Entry price (as stated)                        | Satisfaction | Source                                                                            |
| ------------- | ---------------------------------------------- | ------------ | --------------------------------------------------------------------------------- |
| Strava        | $11.99/month                                   | ?            | [source](https://strava.com/pricing)                                              |
| Hevy          | Monthly $2.99                                  | 98           | [source](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350) |
| Strong        | $4.99/month                                    | ?            | [source](https://apps.apple.com/app/id464254577)                                  |
| Fitbod        | $15.99/month (June 2026 review; others $12.99) | ?            | [source](https://www.garagegymreviews.com/fitbod-review)                          |
| TrainingPeaks | $19.95 monthly                                 | ?            | [source](https://www.trainingpeaks.com/pricing)                                   |
| Runna         | $19.99 a month (at acquisition)                | ?            | [source](https://the5krunner.com/runna/)                                          |
| TrainHeroic   | custom-priced (Software Advice)                | 96           | [source](https://www.softwareadvice.com/fitness/trainheroic-profile/)             |

### Feature comparison

| Competitor    | goal setting | progress tracking | workout plans | family accounts | web app |
| ------------- | ------------ | ----------------- | ------------- | --------------- | ------- |
| Strava        | ·            | yes               | ·             | ·               | ·       |
| Hevy          | ·            | yes               | yes           | ·               | ·       |
| Strong        | ·            | yes               | yes           | ·               | ·       |
| Fitbod        | ·            | ·                 | yes           | ·               | ·       |
| TrainingPeaks | ·            | yes               | yes           | ·               | ·       |
| Runna         | ·            | ·                 | yes           | ·               | ·       |
| TrainHeroic   | ·            | ·                 | yes           | ·               | ·       |

"·" means no source we saw showed it, not that the product lacks it.

### Strengths and weaknesses reported

- **Strava** — strengths: none recorded. Weaknesses: Features moved behind paywall; Price increases; Poorly communicated, inconsistent price rises; Year in Sport recap paywalled; Developer API now requires paid subscription.
- **Hevy** — strengths: Free tier described as fully functional; Low price. Weaknesses: Free tier capped on routines, custom exercises and graph history (single source); No Garmin integration; Social feed cannot be switched off.
- **Strong** — strengths: Unlimited workout logging free; Data remains available without PRO. Weaknesses: Three-template free cap; Several different prices listed; Three-template cap.
- **Fitbod** — strengths: none recorded. Weaknesses: No full free tier; Price increase; Price; Bugs; Android glitches; Ticket-only support.
- **TrainingPeaks** — strengths: none recorded. Weaknesses: Free tier restricts workout scheduling; Refunds only within 7 days (third-party quote); Repeated premium upsell prompt; Poor customer service; Inconsistent Android/iOS experience.
- **Runna** — strengths: Plans and support praised; Apple Watch integration. Weaknesses: Price; App bugs; Audio prompts stop unless screen stays on; Slow fixes.
- **TrainHeroic** — strengths: Ease of use. Weaknesses: Smaller exercise library; Pricing jumps at athlete tiers; Cumbersome client and billing management.

### Market gaps

- Only 0 of 7 compared products show goal setting.
- Only 0 of 7 compared products show family accounts.
- Only 0 of 7 compared products show web app.
- Reported weakness: Features moved behind paywall
- Reported weakness: Price increases
- Reported weakness: Poorly communicated, inconsistent price rises
- Reported weakness: Year in Sport recap paywalled
- Reported weakness: Developer API now requires paid subscription
- Reported weakness: Free tier capped on routines, custom exercises and graph history (single source)

### Demand evidence

- Hevy: 110000 reviews on Apple App Store (US) (https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350)
- TrainHeroic: 8 reviews on Software Advice (https://www.softwareadvice.com/fitness/trainheroic-profile/)

## HLG opportunity

- **HLG would use it:** Venuewise
- **External customers:** Parents of youth athletes
- **Industries:** athletic, hockey, sports
- **Cross-sells with:** AthleteHuddle, HomeHuddle
- **Advantage:** hockey

## Technical build report

**Modules and features:** goal setting, progress tracking, workout plans, family accounts, web app

| Feature           | What HLG has                               | Action  | Where                                               |
| ----------------- | ------------------------------------------ | ------- | --------------------------------------------------- |
| goal setting      | Factory record-keeping assembler (partial) | correct | `packages/venture-studio/src/lifecycle/assemble.ts` |
| progress tracking | Factory record-keeping assembler (partial) | correct | `packages/venture-studio/src/lifecycle/assemble.ts` |
| workout plans     | nothing                                    | develop | —                                                   |
| family accounts   | HomeHuddle families and members (partial)  | correct | `homehuddle:homehuddle/join.html`                   |
| web app           | Installable web app shell (partial)        | correct | `homehuddle:homehuddle/manifest.json`               |

- **Outside services:** none
- **Infrastructure:** existing Supabase and hosting; no new paid service assumed beyond the list above.
- **Security:** sign-in, per-customer data isolation, encrypted transport, no secrets in code.
- **Compliance:** Privacy review before sale; Data retention and deletion policy
- **Effort (estimate):** 8-14 days
- **Development cost (estimate at $600/day):** $4,800-$8,400
- **Operating cost (estimate):** $30/month
- **Testing:** unit, integration, access-control and acceptance tests must pass before release.
- **Deployment:** held until you approve it separately.

## Commercial analysis

_Pricing is a proposal. Margins, break-even and scenarios are calculations from assumptions._

- **Setup fee:** $0
- **Tiers:** Athlete $7/month
- **Other revenue:** none
- **Gross margin:** 64%
- **Break-even:** 130 customers — Customers paying $6.99/month needed to recover mid-estimate development cost in 12 months plus running cost.
- **Time to first revenue:** 22-59 days

| Scenario (year one) | Customers at month 12 | Revenue | Cost    |
| ------------------- | --------------------- | ------- | ------- |
| conservative        | 50                    | $2,272  | $7,773  |
| moderate            | 300                   | $13,631 | $11,840 |
| aggressive          | 1500                  | $68,153 | $31,361 |

## Marketing analysis

- **Ideal customer:** Parents of youth athletes
- **Pain points:** No record of progress; Training plans are generic
- **Positioning:** The athlete's own record, owned by the family.
- **Sales message:** See the season's progress, not just the score.
- **Channels:** HomeHuddle families, Local clubs
- **Prospect criteria:** Families with an athlete on a travel team.
- **Outreach:** Content, search and referral. No unsolicited messages.
- **Demonstration:** Log a skill goal and show three months of progress.
- **Partners:** none identified
- **Launch:** Pilot with a few users, fix what they hit, then open sign-up once billing works.

## Risks and uncertainties

- Regulated data or activity; legal review is needed before sale.
- Effort, cost, price and customer counts are estimates, not measurements.

## Your decision

**Do you authorize HLG Digital to develop this product?**
Approve · Request additional research · Request revisions · Defer · Reject
