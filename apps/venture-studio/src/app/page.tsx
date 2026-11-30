import { StudioShell } from "@/components/StudioShell";
import { Card, Grid, Empty, Badge, colors } from "@/components/ui";
import { ProvisioningBanner } from "@/components/sections";
import { listOpportunities } from "@/lib/data";
import { loadLocalDiscovery, loadLocalNpm } from "@/lib/discovery-local";
import {
  EVALUATION_DIMENSIONS,
  NOT_RESEARCHED,
  SCORED_DIMENSIONS,
  SHORT_LABEL,
  OPPORTUNITY_STATUSES,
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
        title="Software we could build"
        sub="The best candidates in each HLG area, scored. Advice only: you decide."
      >
        <details style={{ marginBottom: 12, fontSize: 12.5, color: colors.dim }}>
          <summary style={{ cursor: "pointer", color: colors.text }}>
            How to read the score (and what it does not tell you)
          </summary>
          <p style={{ margin: "8px 0 4px" }}>
            The <strong>fit score</strong> (0–100) is <strong>provisional</strong>: it
            uses the {SCORED_DIMENSIONS.length} of {EVALUATION_DIMENSIONS.length}{" "}
            evaluation factors that can be measured today —{" "}
            {SCORED_DIMENSIONS.map(
              (k) => EVALUATION_DIMENSIONS.find((d) => d.key === k)?.label,
            ).join(", ")}
            . It tells you how well a project fits HLG and how feasible it looks to
            build on. Every number is scored so that <strong>higher is better</strong>{" "}
            (a high legal number means safer; a high ease number means easier). It
            cannot tell you whether it will make money.
          </p>
          <p style={{ margin: "4px 0" }}>
            <strong>Not yet researched</strong> (so not scored, and never guessed):{" "}
            {NOT_RESEARCHED.map(
              (k) => EVALUATION_DIMENSIONS.find((d) => d.key === k)?.label,
            ).join(", ")}
            . Good candidates are the ones to research next.
          </p>
          <p style={{ margin: "4px 0" }}>
            <strong>What HL-BOS has</strong>
            {
              " is a keyword match against HL-BOS\u2019s list of building blocks. \u201CPlanned\u201D means not built yet. It is not a promise that code can be reused."
            }
          </p>
          <p style={{ margin: "4px 0 0" }}>
            <strong>Advice</strong> is <em>build</em> (strong fit, permissive licence,
            an HL-BOS building block, and proof of an audience), <em>partner</em> (a
            real audience already, or a licence that stops copying), or <em>watch</em>.
            It is a recommendation, never a decision.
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
                      <tr key={c.repo.url}>
                        <td style={{ ...cell, width: "32%" }}>
                          <a
                            href={c.repo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: colors.accent }}
                          >
                            {c.repo.fullName}
                          </a>
                          <div style={{ color: colors.dim }}>
                            {(c.repo.description ?? "").slice(0, 110)}
                          </div>
                          <div style={{ color: colors.dim, marginTop: 4 }}>
                            ★ {c.repo.stars.toLocaleString()} · demand{" "}
                            {c.repo.popularity ?? "–"}/100 (measured) ·{" "}
                            {c.repo.license ?? "no licence"}
                          </div>
                        </td>
                        <td style={{ ...cell, width: "20%" }}>
                          <div style={{ fontSize: 20, fontWeight: 700 }}>
                            {c.buildScore ?? "–"}
                          </div>
                          <div style={{ color: colors.dim }}>
                            {c.scoredCount} of {c.totalDimensions} factors
                          </div>
                          <div style={{ color: colors.dim, marginTop: 4 }}>
                            {c.dimensions
                              .map((d) => `${SHORT_LABEL[d.key] ?? d.label} ${d.score}`)
                              .join(" · ")}
                          </div>
                        </td>
                        <td style={{ ...cell, width: "22%" }}>
                          {c.related.length === 0 ? (
                            <span style={{ color: colors.dim }}>
                              Nothing in HL-BOS&apos;s catalog matches
                            </span>
                          ) : (
                            c.related.map((r) => (
                              <div key={r.name}>
                                {r.name}{" "}
                                <span style={{ color: colors.dim }}>
                                  ({r.maturity})
                                </span>
                              </div>
                            ))
                          )}
                        </td>
                        <td style={cell}>
                          <Badge
                            tone={
                              c.advice.recommendation === "build"
                                ? "good"
                                : c.advice.recommendation === "partner"
                                  ? "accent"
                                  : "neutral"
                            }
                          >
                            {c.advice.recommendation}
                          </Badge>
                          <div style={{ color: colors.dim, marginTop: 4 }}>
                            {c.advice.rationale}
                          </div>
                        </td>
                      </tr>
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
