import {
  TIER_LABEL,
  latestDecision,
  type Grade,
} from "@hl-bos/venture-studio/lifecycle";

import { runVenturesAction } from "@/actions/ventures";
import { Banner, Empty, Page, primary } from "@/components/agency-ui";
import { C } from "@/components/presence-style";
import { Card } from "@/components/ui";
import { lastTechnicalRun, lifecycleRepo } from "@/lib/ventures";

export const dynamic = "force-dynamic";

const g = (x: Grade) => `${x.score ?? "–"}${x.complete ? "" : "*"}`;
const cell = {
  padding: "8px 10px",
  borderTop: `1px solid ${C.border}`,
  fontSize: 13,
  textAlign: "left" as const,
};

export default async function Ventures({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; err?: string }>;
}) {
  const q = await searchParams;
  const s = await lifecycleRepo().load();
  const technical = await lastTechnicalRun();
  const latest = [...new Map(s.prospectuses.map((p) => [p.key, p])).values()].sort(
    (a, b) =>
      Number(b.qualified) - Number(a.qualified) ||
      (b.grades.commercial.score ?? 0) - (a.grades.commercial.score ?? 0),
  );
  return (
    <Page
      title="Ventures"
      intro="Software we could build or finish. Open one to read it and decide. Nothing is built without your approval."
    >
      <Banner {...q} />
      <form action={runVenturesAction} style={{ marginBottom: 16 }}>
        <button style={primary}>Run discovery and evaluation now</button>
      </form>
      <Card title={`Opportunities (${latest.length})`}>
        {latest.length === 0 ? (
          <Empty>Nothing has been evaluated yet. Press the button above.</Empty>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {[
                  "Product",
                  "Quality",
                  "Fit",
                  "Feasibility",
                  "Commercial",
                  "Recommendation",
                  "Build time",
                  "Your decision",
                ].map((h) => (
                  <th key={h} style={{ ...cell, color: C.muted }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {latest.map((p) => (
                <tr key={p.key}>
                  <td style={cell}>
                    <a href={`/ventures/${p.key}`} style={{ color: C.link }}>
                      {p.name}
                    </a>
                  </td>
                  <td style={cell}>{g(p.grades.quality)}</td>
                  <td style={cell}>{g(p.grades.fit)}</td>
                  <td style={cell}>{g(p.grades.feasibility)}</td>
                  <td style={cell}>{g(p.grades.commercial)}</td>
                  <td style={cell}>
                    {p.action.replaceAll("_", " ")}
                    {p.qualification === "conditional"
                      ? " (with conditions)"
                      : p.qualification === "none"
                        ? " (not qualified)"
                        : ""}
                  </td>
                  <td style={cell}>{TIER_LABEL[p.tier]}</td>
                  <td style={cell}>
                    {latestDecision(s, p.key)?.decision ?? "none yet"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p style={{ color: C.muted, fontSize: 12 }}>
          * incomplete: not enough evidence for the whole grade.
        </p>
      </Card>
      <Card title="Open-source and package sources">
        {technical ? (
          <p style={{ fontSize: 13 }}>
            Last run {technical.startedAt.slice(0, 10)}:{" "}
            {technical.sources
              .map(
                (x) =>
                  `${x.source.replaceAll("_", " ")} ${x.status.replaceAll("_", " ")}`,
              )
              .join(" · ")}
            .
          </p>
        ) : (
          <Empty>
            Not run yet. It runs by itself once a week while the console is open.
          </Empty>
        )}
        <p style={{ color: C.muted, fontSize: 12 }}>
          Commercial software sites are not collected automatically. Their records come
          from researched files with source links.
        </p>
      </Card>
      <Card title="Factory builds">
        {s.jobs.length === 0 ? (
          <Empty>No build has been approved.</Empty>
        ) : (
          s.jobs.map((j) => (
            <div
              key={j.id}
              style={{
                borderTop: `1px solid ${C.border}`,
                padding: "8px 0",
                fontSize: 13,
              }}
            >
              <strong>{j.opportunityKey}</strong>: {j.status.replaceAll("_", " ")}
              {j.issues.length ? (
                <div style={{ color: C.red }}>{j.issues[0]}</div>
              ) : null}
              <div style={{ color: C.muted }}>
                {j.steps
                  .filter((x) => x.status === "passed")
                  .map((x) => x.step.replaceAll("_", " "))
                  .join(" · ")}
              </div>
            </div>
          ))
        )}
      </Card>
    </Page>
  );
}
