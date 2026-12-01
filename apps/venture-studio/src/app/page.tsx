import { StudioShell } from "@/components/StudioShell";
import { Card, Grid, Empty, Badge, colors } from "@/components/ui";
import { ProvisioningBanner } from "@/components/sections";
import { listOpportunities } from "@/lib/data";
import { CandidateRow } from "@/components/CandidateRow";
import { NicheRow } from "@/components/NicheRow";
import { loadLocalDiscovery, loadLocalNpm } from "@/lib/discovery-local";
import {
  NOT_RESEARCHED,
  NICHES,
  OPPORTUNITY_STATUSES,
  rankNiches,
  RESEARCH,
  SCORED_DIMENSIONS,
} from "@hl-bos/venture-studio";

export const dynamic = "force-dynamic";

const cell = {
  padding: "8px 10px",
  borderBottom: `1px solid ${colors.border}`,
  fontSize: 12.5,
  verticalAlign: "top",
} as const;

export default async function Overview() {
  const list = await listOpportunities();
  const gh = loadLocalDiscovery();
  const niches = rankNiches(NICHES);
  const npm = loadLocalNpm();
  const counts = new Map<string, number>();
  for (const o of list.items) counts.set(o.status, (counts.get(o.status) ?? 0) + 1);

  return (
    <StudioShell view="overview">
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>Executive Overview</h1>
      <p style={{ color: colors.dim, fontSize: 13, marginTop: 0 }}>
        What the open-source search has found for HLG, and where your own opportunity
        pipeline stands. Nothing here is invented: where there is no data, it says so.
      </p>

      <Card
        title="Market opportunities"
        sub="Found from the market side: niches where buyers have real, evidenced pain, scored the same way"
      >
        {niches.length === 0 ? (
          <Empty>
            No market research has been done yet, so there is nothing to show. None is
            invented.
          </Empty>
        ) : (
          <>
            <details style={{ marginBottom: 12, fontSize: 12.5, color: colors.dim }}>
              <summary style={{ cursor: "pointer", color: colors.text }}>
                How these were found, and how far to trust them
              </summary>
              <p style={{ margin: "8px 0 4px" }}>
                {
                  "Each niche is a named buyer segment and a specific problem, found by looking for evidence of pain first (complaints about existing products, price rises, products that shut down, segments the incumbents ignore) and only then naming the niche. Each one cites at least three pieces of evidence from at least two different sites. They are scored on the same factors as the software candidates below, except that acquisition does not apply: there is no existing project to buy. Higher is always better."
                }
              </p>
              <p style={{ margin: "4px 0" }}>
                <strong>How far to trust it:</strong>
                {` researched ${NICHES.researchedOn}. No researcher could open a web page, so every finding comes from search results, and confidence is capped at medium. Confirm any price on the vendor's own page. "Speed" (time to revenue) and "Ease" (how hard to build) are judgements, and say so.`}
              </p>
              {NICHES.spotChecks.length > 0 ? (
                <div style={{ margin: "4px 0" }}>
                  <strong>Independent re-checks:</strong>
                  {NICHES.spotChecks.map((c) => (
                    <div key={c.claim}>
                      {c.outcome === "confirmed" ? "✓" : "✗"} {c.claim} —{" "}
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: colors.accent }}
                      >
                        {c.outcome}
                      </a>
                      . {c.note}
                    </div>
                  ))}
                </div>
              ) : null}
              {NICHES.limitations.length > 0 ? (
                <div style={{ margin: "4px 0" }}>
                  <strong>Limits:</strong>
                  {NICHES.limitations.slice(0, 6).map((l, i) => (
                    <div key={`${i}-${l.slice(0, 20)}`}>• {l}</div>
                  ))}
                </div>
              ) : null}
            </details>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ textAlign: "left", color: colors.dim }}>
                    <th style={cell}>Niche</th>
                    <th style={cell}>Score</th>
                    <th style={cell}>The market</th>
                    <th style={cell}>What already exists</th>
                    <th style={cell}>Advice</th>
                  </tr>
                </thead>
                <tbody>
                  {niches.map((s) => (
                    <NicheRow
                      key={s.niche.key}
                      s={s}
                      oss={gh.nicheCoverage?.[s.niche.key]}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <Card
        title="Software we could build"
        sub="The best candidates in each HLG area, scored. Advice only: you decide."
      >
        <details style={{ marginBottom: 12, fontSize: 12.5, color: colors.dim }}>
          <summary style={{ cursor: "pointer", color: colors.text }}>
            How to read the score, and how far to trust it
          </summary>
          <p style={{ margin: "8px 0 4px" }}>
            {"Each candidate is scored 0\u2013100 on up to 11 factors, and "}
            <strong>higher is always better</strong>
            {
              " (a high legal number means safer, high ease means easier, high \u201Cnot crowded\u201D means fewer competitors). The score is the weighted average of the factors that have evidence. A factor with no evidence is left out, never counted as zero, and each row says how many of the 11 were scored."
            }
          </p>
          <p style={{ margin: "4px 0" }}>
            <strong>From the data</strong> ({SCORED_DIMENSIONS.length} factors): fit,
            leverage on what HL-BOS has, legal safety, ease and evidence quality.{" "}
            <strong>From research</strong> ({NOT_RESEARCHED.length} factors): market
            pain, revenue potential, time to revenue, competitive pressure, AI leverage
            and acquisition suitability. Open any row to see each factor with its
            sources.
          </p>
          <p style={{ margin: "4px 0" }}>
            <strong>How far to trust the research:</strong>{" "}
            {RESEARCH.markets.length === 0
              ? "No research has been done yet."
              : `researched ${RESEARCH.researchedOn}. No researcher could open a web page, so every finding comes from search results, and confidence is capped at medium. Confirm any price on the vendor's own page before relying on it. "Speed" (time to revenue) is always a judgement, and says so.`}
          </p>
          {RESEARCH.spotChecks.length > 0 ? (
            <div style={{ margin: "4px 0" }}>
              <strong>Independent re-checks:</strong>
              {RESEARCH.spotChecks.map((c) => (
                <div key={c.claim}>
                  {c.outcome === "confirmed" ? "✓" : "✗"} {c.claim} —{" "}
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: colors.accent }}
                  >
                    {c.outcome}
                  </a>
                  . {c.note}
                </div>
              ))}
            </div>
          ) : null}
          <p style={{ margin: "4px 0" }}>
            <strong>What HL-BOS has</strong>
            {
              " is a keyword match against HL-BOS\u2019s list of building blocks. \u201CPlanned\u201D means not built yet. It is not a promise that code can be reused."
            }
          </p>
          <p style={{ margin: "4px 0 0" }}>
            <strong>Advice</strong> is <em>build</em> (strong fit, permissive licence, a
            building block, an audience, and a market that pays and is not crowded),{" "}
            <em>partner</em> (a real audience already, a crowded market, or a licence
            that stops copying) or <em>watch</em>. It is a recommendation, never a
            decision.
          </p>
        </details>
        {gh.state === "ready" && gh.candidates ? (
          Object.entries(gh.candidates).map(([key, list]) => (
            <div key={key} style={{ marginBottom: 18 }}>
              <h3 style={{ fontSize: 14, margin: "0 0 6px" }}>
                {gh.triage?.areas[key]?.label ?? key}
              </h3>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ textAlign: "left", color: colors.dim }}>
                      <th style={cell}>Candidate</th>
                      <th style={cell}>Fit score</th>
                      <th style={cell}>What HL-BOS has</th>
                      <th style={cell}>Advice</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((c) => (
                      <CandidateRow key={c.repo.url} c={c} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        ) : (
          <Empty>
            No search results are saved on this computer yet, so there is nothing to
            score — none are invented. Open Discovery to fetch them.
          </Empty>
        )}
      </Card>

      <Card
        title="Everything the search found"
        sub="All open-source projects, sorted into the areas HLG works in"
        right={
          <a href="/discovery" style={{ color: colors.accent, fontSize: 13 }}>
            See the full shortlists →
          </a>
        }
      >
        {gh.state === "ready" && gh.triage ? (
          <>
            <p style={{ margin: "0 0 12px", fontSize: 13.5 }}>
              <strong>{gh.triage.total.toLocaleString()}</strong> open-source
              repositories
              {npm.state === "ready" && npm.triage ? (
                <>
                  {" "}
                  and <strong>{npm.triage.total.toLocaleString()}</strong> reusable npm
                  packages
                </>
              ) : null}{" "}
              were found and sorted into HLG&apos;s areas. Search run on {gh.ranOn}
              {gh.partial ? " (partial)" : ""}.{" "}
              <span style={{ color: colors.dim }}>
                Scores are advice: how well a project fits HLG is estimated, and market
                size, customers, pricing and competitors have not been researched.
              </span>
            </p>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ textAlign: "left", color: colors.dim }}>
                    <th style={cell}>Area</th>
                    <th style={cell}>Repositories</th>
                    <th style={cell}>npm packages</th>
                    <th style={cell}>Best three (highest fit first)</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(gh.triage.areas).map(([key, a]) => (
                    <tr key={key}>
                      <td style={cell}>
                        <strong>{a.label}</strong>
                        {key === "outside-core" ? (
                          <div style={{ color: colors.dim }}>
                            most popular, not in HLG&apos;s areas
                          </div>
                        ) : null}
                      </td>
                      <td style={cell}>{a.count.toLocaleString()}</td>
                      <td style={cell}>
                        {npm.state === "ready" && npm.triage
                          ? (npm.triage.areas[key]?.count ?? 0).toLocaleString()
                          : "–"}
                      </td>
                      <td style={cell}>
                        {a.top.slice(0, 3).map((r) => (
                          <div key={r.url} style={{ marginBottom: 6 }}>
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: colors.accent }}
                            >
                              {r.fullName}
                            </a>{" "}
                            <span style={{ color: colors.dim }}>
                              {r.suitability !== null && key !== "outside-core"
                                ? `fit ${r.suitability}/100 · `
                                : ""}
                              ★ {r.stars.toLocaleString()}
                            </span>
                            <div style={{ color: colors.dim }}>
                              {(r.description ?? "").slice(0, 90)}
                            </div>
                          </div>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <Empty>
            No search results are saved on this computer yet, so there is nothing to
            show — none are invented. Open Discovery to fetch them.
          </Empty>
        )}
      </Card>

      <h2 style={{ fontSize: 16, margin: "26px 0 4px" }}>Your opportunity pipeline</h2>
      <p style={{ color: colors.dim, fontSize: 13, marginTop: 0 }}>
        This part tracks opportunities you capture, weigh and decide on. It needs the
        Studio&apos;s database, which is not connected on this computer, so it is empty
        for now. The search results above do not need it.
      </p>
      <ProvisioningBanner detail={list} />

      <Card title="Pipeline" sub="Opportunities by status">
        {list.items.length === 0 ? (
          <Empty>
            {list.provisioning === "ready"
              ? "No opportunities captured yet. Use “New Opportunity” to add the first one."
              : "No live data in this environment — see the notice above."}
          </Empty>
        ) : (
          <Grid min={140}>
            {OPPORTUNITY_STATUSES.map((s) => (
              <div
                key={s}
                style={{
                  border: `1px solid ${colors.border}`,
                  borderRadius: 10,
                  padding: 12,
                }}
              >
                <div style={{ fontSize: 22, fontWeight: 700 }}>
                  {counts.get(s) ?? 0}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: colors.dim,
                    textTransform: "capitalize",
                  }}
                >
                  {s}
                </div>
              </div>
            ))}
          </Grid>
        )}
      </Card>

      <Grid min={260}>
        <Card title="Highest reuse" sub="The trustworthy headline metric (measured)">
          <Empty>
            Reuse rankings appear once opportunities are captured and analyzed.
          </Empty>
        </Card>
        <Card
          title="Estimated ARR / build time"
          sub="Projections only — never booked revenue"
        >
          <Empty>
            <Badge tone="neutral">no data</Badge> — projections require evaluations;
            V2-1 never shows a fabricated ARR.
          </Empty>
        </Card>
        <Card
          title="Factory utilization"
          sub="From the hlvs Software Factory (read-only)"
        >
          <Empty>
            Wired to the Factory read model; shows real state once opportunities reach a
            Build decision.
          </Empty>
        </Card>
      </Grid>
    </StudioShell>
  );
}
