# Product prospectus: Job search organizer with resume tailoring

Generated 2026-12-23 · reference `42786e04f3ceec6a` · Tier 3: 8-14 days

## Executive recommendation

**DEFER** — not qualified.

| Grade                               | Result                                            |
| ----------------------------------- | ------------------------------------------------- |
| Software quality (the market's bar) | 39/100 (40% evidence, low confidence, INCOMPLETE) |
| HLG strategic fit                   | 38/100 (100% evidence, medium confidence)         |
| Development feasibility             | 67/100 (100% evidence, low confidence)            |
| Commercial potential                | 90/100 (90% evidence, low confidence)             |

- The evidence is not complete enough to recommend spending on it yet.
- Grades: quality bar 39, fit 38, feasibility 67, commercial 90.

**What is missing before this can be recommended**

- Only 3 competitors are on record; five are needed.

## Product intelligence

- **Concept:** Track applications and tailor a resume to each posting without inventing anything.
- **Business problem:** Tailoring each resume by hand is slow, and AI tools make things up.

| Competitor       | Entry price (as stated) | Satisfaction | Source                                                                                         |
| ---------------- | ----------------------- | ------------ | ---------------------------------------------------------------------------------------------- |
| Teal             | $29/month               | 80           | [source](https://resumly.ai/answers/teal-review)                                               |
| Huntr            | $40 billed monthly      | ?            | [source](https://resumehog.com/blog/posts/huntr-review-2026-is-this-job-tracker-worth-it.html) |
| Simplify Copilot | $39.99 per month        | 96           | [source](https://careery.pro/blog/ai-job-search/simplify-copilot-review)                       |

### Feature comparison

| Competitor       | document generation | progress tracking | goal setting | web app |
| ---------------- | ------------------- | ----------------- | ------------ | ------- |
| Teal             | yes                 | yes               | ·            | yes     |
| Huntr            | yes                 | yes               | ·            | yes     |
| Simplify Copilot | yes                 | yes               | ·            | yes     |

"·" means no source we saw showed it, not that the product lacks it.

### Strengths and weaknesses reported

- **Teal** — strengths: Generous free tracker; Clean interface. Weaknesses: Basic templates; Weak non-US features; Weekly price feels like bait-and-switch; Billing mechanics; Formatting issues.
- **Huntr** — strengths: Keeps applications organized. Weaknesses: Expensive for most job seekers; Too bare-bones for high-volume applying; Price.
- **Simplify Copilot** — strengths: none recorded. Weaknesses: Lower accuracy on Workday; Generic AI answers; No-refund policy; Weekly auto-renewal.

### Market gaps

- Reported weakness: Basic templates
- Reported weakness: Weak non-US features
- Reported weakness: Weekly price feels like bait-and-switch
- Reported weakness: Billing mechanics
- Reported weakness: Formatting issues
- Reported weakness: Expensive for most job seekers

### Demand evidence

- Teal: 106 reviews on Trustpilot (https://www.trustpilot.com/review/tealhq.com?page=3)
- Simplify Copilot: 3700 reviews on Chrome Web Store (reported) (https://careery.pro/blog/ai-job-search/simplify-copilot-review)

## HLG opportunity

- **HLG would use it:** no
- **External customers:** Job seekers
- **Industries:** career development, workforce
- **Cross-sells with:** ATS Resume Optimizer
- **Advantage:** hiring drivers

## Technical build report

**Modules and features:** document generation, progress tracking, goal setting, web app

| Feature             | What HLG has                                      | Action    | Where                                               |
| ------------------- | ------------------------------------------------- | --------- | --------------------------------------------------- |
| document generation | Resume and document generation (built undeployed) | integrate | `packages/ats-resume/src/optimizer.ts`              |
| progress tracking   | Factory record-keeping assembler (partial)        | correct   | `packages/venture-studio/src/lifecycle/assemble.ts` |
| goal setting        | Factory record-keeping assembler (partial)        | correct   | `packages/venture-studio/src/lifecycle/assemble.ts` |
| web app             | Installable web app shell (partial)               | correct   | `homehuddle:homehuddle/manifest.json`               |

- **Outside services:** AI model usage
- **Infrastructure:** existing Supabase and hosting; no new paid service assumed beyond the list above.
- **Security:** sign-in, per-customer data isolation, encrypted transport, no secrets in code.
- **Compliance:** Privacy review before sale; Data retention and deletion policy
- **Effort (estimate):** 6-12 days
- **Development cost (estimate at $600/day):** $3,600-$7,200
- **Operating cost (estimate):** $40/month
- **Testing:** unit, integration, access-control and acceptance tests must pass before release.
- **Deployment:** held until you approve it separately.

## Commercial analysis

_Pricing is a proposal. Margins, break-even and scenarios are calculations from assumptions._

- **Setup fee:** $0
- **Tiers:** Job seeker $14/month
- **Other revenue:** none
- **Gross margin:** 81%
- **Break-even:** 44 customers — Customers paying $14/month needed to recover mid-estimate development cost in 12 months plus running cost.
- **Time to first revenue:** 20-57 days

| Scenario (year one) | Customers at month 12 | Revenue  | Cost    |
| ------------------- | --------------------- | -------- | ------- |
| conservative        | 50                    | $4,550   | $6,759  |
| moderate            | 300                   | $27,300  | $11,157 |
| aggressive          | 1500                  | $136,500 | $32,264 |

## Marketing analysis

- **Ideal customer:** Job seekers
- **Pain points:** Generic resumes get no replies; Invented claims
- **Positioning:** Tailoring you can defend in the interview.
- **Sales message:** Every line traced to what you really did.
- **Channels:** Search, Driver recruitment candidates
- **Prospect criteria:** People actively applying.
- **Outreach:** Content, search and referral. No unsolicited messages.
- **Demonstration:** Paste a posting and show the tailored resume with its sources.
- **Partners:** none identified
- **Launch:** Pilot with a few users, fix what they hit, then open sign-up once billing works.

## Risks and uncertainties

- Regulated data or activity; legal review is needed before sale.
- Depends on an outside service: AI model usage.
- Effort, cost, price and customer counts are estimates, not measurements.

## Your decision

**Do you authorize HLG Digital to develop this product?**
Approve · Request additional research · Request revisions · Defer · Reject
