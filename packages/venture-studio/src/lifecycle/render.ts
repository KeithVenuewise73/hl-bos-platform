/** A prospectus as a document the CEO can read. */
import type { Grade } from "./grading";
import { ASSUMPTIONS, TIER_LABEL, type Prospectus } from "./prospectus";

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const words = (s: string) => s.replaceAll("_", " ");
const list = (items: string[], none = "None recorded.") =>
  items.length ? items.map((i) => `- ${i}`).join("\n") : none;
const cell = (s: string) => s.replaceAll("|", "/").replaceAll("\n", " ");
const g = (x: Grade) =>
  `${x.score ?? "no score"}${x.score === null ? "" : "/100"} (${Math.round(x.coverage * 100)}% evidence, ${x.confidence} confidence${x.complete ? "" : ", INCOMPLETE"})`;

export function renderProspectus(p: Prospectus): string {
  const d = p.def;
  return `# Product prospectus: ${p.name}
${p.nonproduction ? "\n**NONPRODUCTION TEST FIXTURE. Not a real product.**\n" : ""}
Generated ${p.generatedOn} · reference \`${p.hash}\` · ${TIER_LABEL[p.tier]}

## Executive recommendation
**${words(p.action).toUpperCase()}**${p.qualification === "full" ? " — qualified for your decision." : p.qualification === "conditional" ? " — qualified WITH CONDITIONS." : " — not qualified."}

| Grade | Result |
|---|---|
| Software quality (the market's bar) | ${g(p.grades.quality)} |
| HLG strategic fit | ${g(p.grades.fit)} |
| Development feasibility | ${g(p.grades.feasibility)} |
| Commercial potential | ${g(p.grades.commercial)} |

${list(p.reasons)}
${p.qualification === "conditional" ? `\n**Conditions**\n${list(p.conditions)}\n` : ""}${p.blockers.length ? `\n**What is missing before this can be recommended**\n${list(p.blockers)}\n` : ""}
## Product intelligence
- **Concept:** ${p.concept}
- **Business problem:** ${p.problem}

| Competitor | Entry price (as stated) | Satisfaction | Source |
|---|---|---|---|
${p.competitors.map((c) => `| ${cell(c.name)} | ${cell(c.priceAsStated)} | ${c.satisfaction ?? "?"} | [source](${c.sources[0]}) |`).join("\n")}

### Feature comparison
| Competitor | ${d.requiredFeatures.map(words).join(" | ")} |
|---|${d.requiredFeatures.map(() => "---").join("|")}|
${p.competitors.map((c) => `| ${cell(c.name)} | ${d.requiredFeatures.map((f) => (c.features.includes(f) ? "yes" : "·")).join(" | ")} |`).join("\n")}

"·" means no source we saw showed it, not that the product lacks it.

### Strengths and weaknesses reported
${list(p.competitors.slice(0, 10).map((c) => `**${c.name}** — strengths: ${c.strengths.join("; ") || "none recorded"}. Weaknesses: ${c.weaknesses.join("; ") || "none recorded"}.`))}

### Market gaps
${list(p.marketGaps)}

### Demand evidence
${list(p.demandEvidence, "No public review counts were found.")}

## HLG opportunity
- **HLG would use it:** ${d.fit.internalUsers.join(", ") || "no"}
- **External customers:** ${d.targetCustomers.join(", ")}
- **Industries:** ${d.industries.join(", ")}
- **Cross-sells with:** ${d.fit.relatedProducts.join(", ") || "nothing yet"}
- **Advantage:** ${d.fit.expertise.join(", ") || "none stated"}

## Technical build report
**Modules and features:** ${d.requiredFeatures.map(words).join(", ")}

| Feature | What HLG has | Action | Where |
|---|---|---|---|
${p.reconciliation.lines.map((l) => `| ${words(l.feature)} | ${l.capability ? `${cell(l.capability)} (${words(l.status)})` : "nothing"} | ${l.action} | ${l.paths.map((x) => `\`${x}\``).join(", ") || "—"} |`).join("\n")}

- **Outside services:** ${d.estimate.externalServices.join(", ") || "none"}
- **Infrastructure:** existing Supabase and hosting; no new paid service assumed beyond the list above.
- **Security:** sign-in, per-customer data isolation, encrypted transport, no secrets in code.
- **Compliance:** ${d.compliance.join("; ") || "none identified"}
- **Effort (estimate):** ${p.days[0]}-${p.days[1]} days
- **Development cost (estimate at ${money(ASSUMPTIONS.dayRateUsd)}/day):** ${money(p.developmentCostUsd[0])}-${money(p.developmentCostUsd[1])}
- **Operating cost (estimate):** ${money(p.monthlyOperatingCostUsd)}/month
- **Testing:** unit, integration, access-control and acceptance tests must pass before release.
- **Deployment:** held until you approve it separately.

## Commercial analysis
*Pricing is a proposal. Margins, break-even and scenarios are calculations from assumptions.*
- **Setup fee:** ${money(d.price.setupUsd)}
- **Tiers:** ${d.price.tiers.map((t) => `${t.name} ${money(t.monthlyUsd)}/month`).join(", ") || "none"}
- **Other revenue:** ${d.price.extras.join(", ") || "none"}
- **Gross margin:** ${p.grossMarginPct === null ? "not applicable" : `${p.grossMarginPct}%`}
- **Break-even:** ${p.breakEvenCustomers === null ? "not reachable at this price" : `${p.breakEvenCustomers} customers`} — ${p.breakEvenBasis}
- **Time to first revenue:** ${p.timeToFirstRevenueDays ? `${p.timeToFirstRevenueDays[0]}-${p.timeToFirstRevenueDays[1]} days` : "not applicable"}

| Scenario (year one) | Customers at month 12 | Revenue | Cost |
|---|---|---|---|
${p.scenarios.map((s) => `| ${s.name} | ${s.customersAtMonth12} | ${money(s.year1RevenueUsd)} | ${money(s.year1CostUsd)} |`).join("\n")}

## Marketing analysis
- **Ideal customer:** ${d.targetCustomers.join(", ")}
- **Pain points:** ${d.painPoints.join("; ")}
- **Positioning:** ${d.marketing.positioning}
- **Sales message:** ${d.marketing.message}
- **Channels:** ${d.marketing.channels.join(", ")}
- **Prospect criteria:** ${d.marketing.prospectCriteria}
- **Outreach:** ${d.marketing.outreach}
- **Demonstration:** ${d.marketing.demo}
- **Partners:** ${d.marketing.partners.join(", ") || "none identified"}
- **Launch:** ${d.marketing.launch}

## Risks and uncertainties
${list(p.risks)}

## Your decision
**Do you authorize HLG Digital to develop this product?**
Approve · Request additional research · Request revisions · Defer · Reject
`;
}
