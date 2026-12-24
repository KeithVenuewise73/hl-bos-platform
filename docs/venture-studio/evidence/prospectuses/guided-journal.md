# Product prospectus: Guided journal

Generated 2026-12-23 · reference `9da7d91ab6217e8b` · Tier 2: 4-7 days

## Executive recommendation

**DEFER** — not qualified.

| Grade                               | Result                                            |
| ----------------------------------- | ------------------------------------------------- |
| Software quality (the market's bar) | 40/100 (40% evidence, low confidence, INCOMPLETE) |
| HLG strategic fit                   | 0/100 (100% evidence, medium confidence)          |
| Development feasibility             | 63/100 (100% evidence, low confidence)            |
| Commercial potential                | 82/100 (90% evidence, low confidence)             |

- The evidence is not complete enough to recommend spending on it yet.
- Grades: quality bar 40, fit 0, feasibility 63, commercial 82.

**What is missing before this can be recommended**

- Only 4 competitors are on record; five are needed.

## Product intelligence

- **Concept:** Short daily prompts with mood tracking and private entries.
- **Business problem:** A blank page stops people journaling.

| Competitor | Entry price (as stated)  | Satisfaction | Source                                                                                      |
| ---------- | ------------------------ | ------------ | ------------------------------------------------------------------------------------------- |
| Day One    | Silver ($49.99 USD/year) | ?            | [source](https://dayoneapp.com/guides/premium-subscription/day-one-pricing-features-guide/) |
| Journey    | US$6.99/monthly          | ?            | [source](https://apps.apple.com/app/id1300202543)                                           |
| Daylio     | $4.99 monthly            | 96           | [source](https://play.google.com/store/apps/details?id=net.daylio)                          |
| stoic.     | lifetime premium $249.99 | 96           | [source](https://apps.apple.com/us/app/stoic/id1312926037)                                  |

### Feature comparison

| Competitor | journaling | mood tracking | reminders | web app |
| ---------- | ---------- | ------------- | --------- | ------- |
| Day One    | yes        | ·             | ·         | ·       |
| Journey    | yes        | ·             | ·         | ·       |
| Daylio     | yes        | yes           | ·         | ·       |
| stoic.     | yes        | yes           | ·         | ·       |

"·" means no source we saw showed it, not that the product lacks it.

### Strengths and weaknesses reported

- **Day One** — strengths: 200,000 5-star ratings claimed in listing. Weaknesses: No monthly plan; Paid price rose from $34.99 to $49.99; Price; Sync or saving problems.
- **Journey** — strengths: Long-term users praise diary writing. Weaknesses: Restrictive free tier; Charged after cancelling; Cannot unsubscribe inside the app; Deleted entries unrecoverable.
- **Daylio** — strengths: none recorded. Weaknesses: none recorded.
- **stoic.** — strengths: Journaling usable free. Weaknesses: Many price points; billing period not always clear; Listing shows premium items from about $6.99 to $49.99 without clear billing periods.

### Market gaps

- Only 0 of 4 compared products show reminders.
- Only 0 of 4 compared products show web app.
- Reported weakness: No monthly plan
- Reported weakness: Paid price rose from $34.99 to $49.99
- Reported weakness: Price
- Reported weakness: Sync or saving problems
- Reported weakness: Restrictive free tier
- Reported weakness: Charged after cancelling

### Demand evidence

- Daylio: 393000 reviews on Google Play (via ChoosingTherapy) (https://www.choosingtherapy.com/daylio-app-review/)
- stoic.: 34000 reviews on App Store (https://apps.apple.com/us/app/stoic/id1312926037)

## HLG opportunity

- **HLG would use it:** no
- **External customers:** Adults building a reflection habit
- **Industries:** personal development, wellness
- **Cross-sells with:** nothing yet
- **Advantage:** none stated

## Technical build report

**Modules and features:** journaling, mood tracking, reminders, web app

| Feature       | What HLG has                               | Action  | Where                                               |
| ------------- | ------------------------------------------ | ------- | --------------------------------------------------- |
| journaling    | Factory record-keeping assembler (partial) | correct | `packages/venture-studio/src/lifecycle/assemble.ts` |
| mood tracking | nothing                                    | develop | —                                                   |
| reminders     | HomeHuddle reminders and push (partial)    | correct | `homehuddle:homehuddle/sw.js`                       |
| web app       | Installable web app shell (partial)        | correct | `homehuddle:homehuddle/manifest.json`               |

- **Outside services:** none
- **Infrastructure:** existing Supabase and hosting; no new paid service assumed beyond the list above.
- **Security:** sign-in, per-customer data isolation, encrypted transport, no secrets in code.
- **Compliance:** Privacy review before sale; Data retention and deletion policy
- **Effort (estimate):** 5-7 days
- **Development cost (estimate at $600/day):** $3,000-$4,200
- **Operating cost (estimate):** $20/month
- **Testing:** unit, integration, access-control and acceptance tests must pass before release.
- **Deployment:** held until you approve it separately.

## Commercial analysis

_Pricing is a proposal. Margins, break-even and scenarios are calculations from assumptions._

- **Setup fee:** $0
- **Tiers:** Member $4/month
- **Other revenue:** none
- **Gross margin:** 39%
- **Break-even:** 204 customers — Customers paying $3.99/month needed to recover mid-estimate development cost in 12 months plus running cost.
- **Time to first revenue:** 19-52 days

| Scenario (year one) | Customers at month 12 | Revenue | Cost    |
| ------------------- | --------------------- | ------- | ------- |
| conservative        | 50                    | $1,297  | $4,625  |
| moderate            | 300                   | $7,781  | $8,551  |
| aggressive          | 1500                  | $38,903 | $27,393 |

## Marketing analysis

- **Ideal customer:** Adults building a reflection habit
- **Pain points:** Blank page; Privacy worries
- **Positioning:** Private, short and cheap.
- **Sales message:** Three minutes a day.
- **Channels:** Search, Short video
- **Prospect criteria:** Adults searching for journal apps.
- **Outreach:** Content, search and referral. No unsolicited messages.
- **Demonstration:** Answer today's prompt.
- **Partners:** none identified
- **Launch:** Pilot with a few users, fix what they hit, then open sign-up once billing works.

## Risks and uncertainties

- Regulated data or activity; legal review is needed before sale.
- Effort, cost, price and customer counts are estimates, not measurements.

## Your decision

**Do you authorize HLG Digital to develop this product?**
Approve · Request additional research · Request revisions · Defer · Reject
