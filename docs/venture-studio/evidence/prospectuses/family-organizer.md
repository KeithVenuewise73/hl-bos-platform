# Product prospectus: Family organizer (HomeHuddle)

Generated 2026-12-23 · reference `97ea3081266aeae4` · Tier 2: 4-7 days

## Executive recommendation

**COMPLETE EXISTING** — qualified WITH CONDITIONS.

| Grade                               | Result                                            |
| ----------------------------------- | ------------------------------------------------- |
| Software quality (the market's bar) | 55/100 (50% evidence, low confidence, INCOMPLETE) |
| HLG strategic fit                   | 76/100 (100% evidence, medium confidence)         |
| Development feasibility             | 75/100 (100% evidence, low confidence)            |
| Commercial potential                | 84/100 (90% evidence, low confidence)             |

- HLG already has HomeHuddle; finishing it is cheaper than starting over.
- Grades: quality bar 55, fit 76, feasibility 75, commercial 84.

**Conditions**

- Software quality is only 50% evidenced: try the three leading competitors by hand before spending more than a pilot.

## Product intelligence

- **Concept:** One family calendar fed by team schedules, with reminders and shared lists.
- **Business problem:** Family schedules live in several apps and someone misses a game.

| Competitor               | Entry price (as stated)                                                  | Satisfaction | Source                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------ | ------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| TimeTree                 | about $4.49 a month or $44.99 a year                                     | 90           | [source](https://apps.apple.com/app/952578473)                                                                                    |
| FamCal                   | FamCal Gold Subscription $3.99 (billing period not stated by the source) | 98           | [source](https://apps.apple.com/us/app/id1098999871)                                                                              |
| Cozi                     | shared calendar, lists, and recipes                                      | 96           | [source](https://www.cozi.com/?p=44527)                                                                                           |
| FamilyWall               | 4.99 USD / month                                                         | 97           | [source](https://support.familywall.com/en/support/solutions/articles/47001239196-what-is-included-in-familywall-premium-)        |
| Maple                    | free but offers in-app purchases                                         | 87           | [source](https://apps.apple.com/us/app/maple-family-organizer/id1551070188)                                                       |
| Skylight Calendar (Plus) | $79 USD annually                                                         | 92           | [source](https://www.bestbuy.com/site/reviews/skylight-calendar-15-inch-touchscreen-smart-calendar-and-chore-chart-white/6567807) |

### Feature comparison

| Competitor               | family accounts | calendar | reminders | task lists | web app |
| ------------------------ | --------------- | -------- | --------- | ---------- | ------- |
| TimeTree                 | yes             | yes      | ·         | ·          | ·       |
| FamCal                   | yes             | yes      | ·         | ·          | ·       |
| Cozi                     | yes             | yes      | ·         | yes        | ·       |
| FamilyWall               | yes             | yes      | ·         | ·          | ·       |
| Maple                    | yes             | yes      | ·         | yes        | ·       |
| Skylight Calendar (Plus) | yes             | yes      | ·         | yes        | ·       |

"·" means no source we saw showed it, not that the product lacks it.

### Strengths and weaknesses reported

- **TimeTree** — strengths: none recorded. Weaknesses: Prices vary by country.
- **FamCal** — strengths: none recorded. Weaknesses: Published prices conflict between sources.
- **Cozi** — strengths: Shared calendar and lists free; Very large rating base. Weaknesses: Free calendar view reportedly limited to 30 days; Free calendar cut to 30 days; Alexa grocery sync removed then charged.
- **FamilyWall** — strengths: none recorded. Weaknesses: Location use can drain battery; Listings conflict on monthly price.
- **Maple** — strengths: Meal planning; Positioned as Cozi replacement by a reviewer. Weaknesses: Small rating base; Problems adding family members; Shared calendar access issues; Login code never arrived.
- **Skylight Calendar (Plus)** — strengths: Calendar and chore chart streamline family life; Photo-to-calendar capture. Weaknesses: Expensive hardware; No battery backup; Sources show differing Plus prices; Basic features require subscription; Hardware flimsy for the price.

### Market gaps

- Only 0 of 6 compared products show reminders.
- Only 0 of 6 compared products show web app.
- Reported weakness: Prices vary by country
- Reported weakness: Published prices conflict between sources
- Reported weakness: Free calendar view reportedly limited to 30 days
- Reported weakness: Free calendar cut to 30 days
- Reported weakness: Alexa grocery sync removed then charged
- Reported weakness: Location use can drain battery

### Demand evidence

- TimeTree: 13 reviews on Capterra (https://www.capterra.com/p/246790/TimeTree/reviews/)
- FamCal: 27000 reviews on Apple App Store (https://apps.apple.com/us/app/id1098999871)
- Cozi: 334000 reviews on App Store (via Adapty) (https://adapty.io/paywall-library/cozi-family-organizer/)
- Maple: 40 reviews on App tracker (UK) (https://apptail.io/app/maple-family-organizer-gpib/united-kingdom)

## HLG opportunity

- **HLG would use it:** Venuewise
- **External customers:** Families with children in sports
- **Industries:** family, youth sports
- **Cross-sells with:** HomeHuddle, AthleteHuddle
- **Advantage:** hockey

## Technical build report

**Modules and features:** family accounts, calendar, reminders, task lists, web app

| Feature         | What HLG has                               | Action  | Where                                               |
| --------------- | ------------------------------------------ | ------- | --------------------------------------------------- |
| family accounts | HomeHuddle families and members (partial)  | correct | `homehuddle:homehuddle/join.html`                   |
| calendar        | HomeHuddle family calendar (partial)       | correct | `homehuddle:homehuddle/calendar.html`               |
| reminders       | HomeHuddle reminders and push (partial)    | correct | `homehuddle:homehuddle/sw.js`                       |
| task lists      | Factory record-keeping assembler (partial) | correct | `packages/venture-studio/src/lifecycle/assemble.ts` |
| web app         | Installable web app shell (partial)        | correct | `homehuddle:homehuddle/manifest.json`               |

- **Outside services:** none
- **Infrastructure:** existing Supabase and hosting; no new paid service assumed beyond the list above.
- **Security:** sign-in, per-customer data isolation, encrypted transport, no secrets in code.
- **Compliance:** Privacy policy and terms
- **Effort (estimate):** 4-7 days
- **Development cost (estimate at $600/day):** $2,400-$4,200
- **Operating cost (estimate):** $30/month
- **Testing:** unit, integration, access-control and acceptance tests must pass before release.
- **Deployment:** held until you approve it separately.

## Commercial analysis

_Pricing is a proposal. Margins, break-even and scenarios are calculations from assumptions._

- **Setup fee:** $0
- **Tiers:** Founder (first 100) $5/month, Standard $10/month
- **Other revenue:** none
- **Gross margin:** 51%
- **Break-even:** 120 customers — Customers paying $4.99/month needed to recover mid-estimate development cost in 12 months plus running cost.
- **Time to first revenue:** 18-52 days

| Scenario (year one) | Customers at month 12 | Revenue | Cost    |
| ------------------- | --------------------- | ------- | ------- |
| conservative        | 50                    | $1,622  | $4,455  |
| moderate            | 300                   | $9,731  | $8,427  |
| aggressive          | 1500                  | $48,653 | $27,496 |

## Marketing analysis

- **Ideal customer:** Families with children in sports
- **Pain points:** Schedules scattered across team apps; One parent carries it all
- **Positioning:** Built by a sports family: team feeds in one family view.
- **Sales message:** Every practice, every kid, one calendar.
- **Channels:** Local team parents, Short video, Referrals
- **Prospect criteria:** Parents of children on two or more teams.
- **Outreach:** Content, search and referral. No unsolicited messages.
- **Demonstration:** Add a team feed and show the whole family's week.
- **Partners:** none identified
- **Launch:** Pilot with a few users, fix what they hit, then open sign-up once billing works.

## Risks and uncertainties

- Effort, cost, price and customer counts are estimates, not measurements.

## Your decision

**Do you authorize HLG Digital to develop this product?**
Approve · Request additional research · Request revisions · Defer · Reject
