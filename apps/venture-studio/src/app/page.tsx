import { StudioShell } from "@/components/StudioShell";
import { Card, Grid, Empty, Badge, colors } from "@/components/ui";
import { ProvisioningBanner } from "@/components/sections";
import { listOpportunities } from "@/lib/data";
import { loadLocalDiscovery, loadLocalNpm } from "@/lib/discovery-local";
import { OPPORTUNITY_STATUSES } from "@hl-bos/venture-studio";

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
        title="What the search found"
        sub="Open-source projects, sorted into the areas HLG works in"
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
