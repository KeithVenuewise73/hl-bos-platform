# Product prospectus: Savings goal tracker

Generated 2026-12-23 · reference `1132670b3e4825b3` · Tier 2: 4-7 days

## Executive recommendation

**DEFER** — not qualified.

| Grade                               | Result                                            |
| ----------------------------------- | ------------------------------------------------- |
| Software quality (the market's bar) | 30/100 (30% evidence, low confidence, INCOMPLETE) |
| HLG strategic fit                   | 16/100 (100% evidence, medium confidence)         |
| Development feasibility             | 77/100 (100% evidence, low confidence)            |
| Commercial potential                | 92/100 (90% evidence, low confidence)             |

- The evidence is not complete enough to recommend spending on it yet.
- Grades: quality bar 30, fit 16, feasibility 77, commercial 92.

**What is missing before this can be recommended**

- Only 4 competitors are on record; five are needed.

## Product intelligence

- **Concept:** Name a goal, log what you set aside, watch it fill. No bank connection.
- **Business problem:** Budget apps ask for bank logins and do too much.

| Competitor    | Entry price (as stated)       | Satisfaction | Source                                                                |
| ------------- | ----------------------------- | ------------ | --------------------------------------------------------------------- |
| Monarch       | Core $14.99 per month         | ?            | [source](https://www.monarch.com/pricing)                             |
| Goodbudget    | $10/mo                        | 77           | [source](https://goodbudget.com/signup)                               |
| Copilot Money | $13 monthly plan              | ?            | [source](https://www.fincomparelab.com/guides/copilot-money-pricing/) |
| Qapital       | $3/monthly, 30-day free trial | ?            | [source](https://qapital.com/pricing)                                 |

### Feature comparison

| Competitor    | savings goals | progress tracking | reminders | web app |
| ------------- | ------------- | ----------------- | --------- | ------- |
| Monarch       | yes           | ·                 | ·         | yes     |
| Goodbudget    | yes           | ·                 | ·         | ·       |
| Copilot Money | ·             | ·                 | ·         | yes     |
| Qapital       | yes           | ·                 | ·         | ·       |

"·" means no source we saw showed it, not that the product lacks it.

### Strengths and weaknesses reported

- **Monarch** — strengths: Unlimited household members at no extra cost. Weaknesses: Accounts cannot be hidden from specific household members; Price; Price; Bank syncing hiccups.
- **Goodbudget** — strengths: Free tier with no time limit. Weaknesses: Free tier is manual entry only; Bank sync limited to US banks.
- **Copilot Money** — strengths: none recorded. Weaknesses: No Android app; Web app lacks some iOS features; No free tier.
- **Qapital** — strengths: Pause or cancel anytime. Weaknesses: Basic plan earns users no interest (reviewer report).

### Market gaps

- Only 0 of 4 compared products show progress tracking.
- Only 0 of 4 compared products show reminders.
- Reported weakness: Accounts cannot be hidden from specific household members
- Reported weakness: Price
- Reported weakness: Bank syncing hiccups
- Reported weakness: Free tier is manual entry only
- Reported weakness: Bank sync limited to US banks
- Reported weakness: No Android app

### Demand evidence

- Goodbudget: 14000 reviews on Apple App Store (US) (https://apps.apple.com/us/app/goodbudget-budget-planner/id471112395)

## HLG opportunity

- **HLG would use it:** no
- **External customers:** Families saving for a season or a trip
- **Industries:** financial wellness
- **Cross-sells with:** HomeHuddle
- **Advantage:** none stated

## Technical build report

**Modules and features:** savings goals, progress tracking, reminders, web app

| Feature           | What HLG has                               | Action  | Where                                               |
| ----------------- | ------------------------------------------ | ------- | --------------------------------------------------- |
| savings goals     | Factory record-keeping assembler (partial) | correct | `packages/venture-studio/src/lifecycle/assemble.ts` |
| progress tracking | Factory record-keeping assembler (partial) | correct | `packages/venture-studio/src/lifecycle/assemble.ts` |
| reminders         | HomeHuddle reminders and push (partial)    | correct | `homehuddle:homehuddle/sw.js`                       |
| web app           | Installable web app shell (partial)        | correct | `homehuddle:homehuddle/manifest.json`               |

- **Outside services:** none
- **Infrastructure:** existing Supabase and hosting; no new paid service assumed beyond the list above.
- **Security:** sign-in, per-customer data isolation, encrypted transport, no secrets in code.
- **Compliance:** Privacy policy and terms
- **Effort (estimate):** 3-5 days
- **Development cost (estimate at $600/day):** $1,800-$3,000
- **Operating cost (estimate):** $15/month
- **Testing:** unit, integration, access-control and acceptance tests must pass before release.
- **Deployment:** held until you approve it separately.

## Commercial analysis

_Pricing is a proposal. Margins, break-even and scenarios are calculations from assumptions._

- **Setup fee:** $0
- **Tiers:** Member $3/month
- **Other revenue:** none
- **Gross margin:** 20%
- **Break-even:** 357 customers — Customers paying $2.99/month needed to recover mid-estimate development cost in 12 months plus running cost.
- **Time to first revenue:** 17-50 days

| Scenario (year one) | Customers at month 12 | Revenue | Cost    |
| ------------------- | --------------------- | ------- | ------- |
| conservative        | 50                    | $972    | $3,356  |
| moderate            | 300                   | $5,831  | $7,234  |
| aggressive          | 1500                  | $29,153 | $25,850 |

## Marketing analysis

- **Ideal customer:** Families saving for a season or a trip
- **Pain points:** Will not share bank logins; Too complex
- **Positioning:** Savings goals without handing over a bank password.
- **Sales message:** Watch the jar fill.
- **Channels:** HomeHuddle families, Search
- **Prospect criteria:** Families with a named savings target.
- **Outreach:** Content, search and referral. No unsolicited messages.
- **Demonstration:** Create a tournament-trip goal and add a deposit.
- **Partners:** none identified
- **Launch:** Pilot with a few users, fix what they hit, then open sign-up once billing works.

## Risks and uncertainties

- Effort, cost, price and customer counts are estimates, not measurements.

## Your decision

**Do you authorize HLG Digital to develop this product?**
Approve · Request additional research · Request revisions · Defer · Reject
