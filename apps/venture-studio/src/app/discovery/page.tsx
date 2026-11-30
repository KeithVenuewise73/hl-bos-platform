import { StudioShell } from "@/components/StudioShell";
import { Badge, Card, colors } from "@/components/ui";
import { FetchDiscovery } from "@/components/FetchDiscovery";
import { canRunDiscovery } from "@/lib/discovery-guard";
import { getViewer } from "@/lib/session";
import { loadLocalDiscovery, loadLocalNpm } from "@/lib/discovery-local";

export const dynamic = "force-dynamic";

const cell = {
  padding: "6px 8px",
  borderBottom: `1px solid ${colors.border}`,
  fontSize: 12.5,
  verticalAlign: "top",
} as const;

export default async function Discovery() {
  const canFetch = canRunDiscovery(await getViewer()).ok;
  const d = loadLocalDiscovery();
  const n = loadLocalNpm();

  return (
    <StudioShell view="discovery">
      <h1 style={{ fontSize: 20 }}>Discovery</h1>
      {canFetch ? (
        <Card
          title="Fetch fresh results"
          sub="Runs on this computer and saves here. The searches use the public GitHub and npm services."
        >
          <FetchDiscovery />
        </Card>
      ) : (
        <p style={{ color: colors.dim, fontSize: 13 }}>
          Fetching fresh results is available only in the local desktop Studio.
        </p>
      )}
      {d.state === "none" || !d.triage ? (
        <Card title="No discovery results on this computer yet">
          <p style={{ color: colors.dim, fontSize: 13, margin: 0 }}>
            Nothing has been fetched here, so there is nothing to show — no results are
            invented. Looked in <code>{d.dir}</code>. Once a discovery run is saved
            there, its shortlists appear on this page.
          </p>
        </Card>
      ) : (
        <>
          <p style={{ color: colors.dim, fontSize: 13 }}>
            From <code>{d.file}</code> ({d.origin}), run on {d.ranOn}.{" "}
            {d.partial ? (
              <Badge tone="warn">
                partial: {d.queriesDone} of {d.queriesExpected} searches
              </Badge>
            ) : (
              <Badge tone="good">complete: {d.queriesDone} searches</Badge>
            )}{" "}
            {d.failed ? <Badge tone="warn">{d.failed} failed</Badge> : null}{" "}
            {d.hardLimited ? (
              <Badge tone="neutral">
                {d.hardLimited} hit GitHub&apos;s 1,000-result cap
              </Badge>
            ) : null}
          </p>
          <p style={{ color: colors.dim, fontSize: 13 }}>
            {d.triage.total.toLocaleString()} repositories found ·{" "}
            {d.triage.flaggedNotProduct.toLocaleString()} flagged as reading lists or
            courses (kept, not scored) · {d.triage.considered.toLocaleString()} scored.
            Popularity is measured; HLG suitability is <strong>estimated</strong>.
            Market size, customers, pricing and competitors are{" "}
            <strong>not yet researched</strong>.
          </p>
          {Object.entries(d.triage.areas).map(([key, a]) => (
            <Card
              key={key}
              title={`${a.label} — ${a.count.toLocaleString()} repositories`}
              sub={`Ranked by ${a.rankedBy}. Top ${Math.min(25, a.top.length)}.`}
            >
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ textAlign: "left", color: colors.dim }}>
                    <th style={cell}>#</th>
                    <th style={cell}>Repository</th>
                    <th style={cell}>Stars</th>
                    <th style={cell}>Pop.</th>
                    <th style={cell}>Suit.</th>
                    <th style={cell}>Licence</th>
                    <th style={cell}>What it is</th>
                  </tr>
                </thead>
                <tbody>
                  {a.top.slice(0, 25).map((r, i) => (
                    <tr key={r.url}>
                      <td style={cell}>{i + 1}</td>
                      <td style={cell}>
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: colors.accent }}
                        >
                          {r.fullName}
                        </a>
                      </td>
                      <td style={cell}>{r.stars.toLocaleString()}</td>
                      <td style={cell}>{r.popularity ?? "–"}</td>
                      <td style={cell}>{r.suitability ?? "–"}</td>
                      <td style={cell}>{r.license ?? "–"}</td>
                      <td style={{ ...cell, color: colors.dim }}>
                        {(r.description ?? "").slice(0, 140)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          ))}
        </>
      )}

      <h1 style={{ fontSize: 20, marginTop: 28 }}>Reusable packages (npm)</h1>
      {n.state === "none" || !n.triage ? (
        <Card title="No npm results on this computer yet">
          <p style={{ color: colors.dim, fontSize: 13, margin: 0 }}>
            npm is where JavaScript and TypeScript building blocks are published.
            Nothing has been fetched here, so nothing is shown.
          </p>
        </Card>
      ) : (
        <>
          <p style={{ color: colors.dim, fontSize: 13 }}>
            From <code>{n.file}</code> ({n.origin}) · {n.searches} searches
            {n.failed ? `, ${n.failed} failed` : ""} · {n.triage.total.toLocaleString()}{" "}
            packages. Ranked by <strong>weekly installs</strong> (measured by npm). HLG
            suitability is <strong>not computed for npm yet</strong>.
          </p>
          {Object.entries(n.triage.areas).map(([key, a]) => (
            <Card
              key={key}
              title={`${a.label} — ${a.count.toLocaleString()} packages`}
              sub={`Top ${a.top.length} by weekly installs.`}
            >
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ textAlign: "left", color: colors.dim }}>
                    <th style={cell}>#</th>
                    <th style={cell}>Package</th>
                    <th style={cell}>Weekly installs</th>
                    <th style={cell}>Licence</th>
                    <th style={cell}>What it is</th>
                  </tr>
                </thead>
                <tbody>
                  {a.top.map((p, i) => (
                    <tr key={p.name}>
                      <td style={cell}>{i + 1}</td>
                      <td style={cell}>
                        <a
                          href={p.npmUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: colors.accent }}
                        >
                          {p.name}
                        </a>
                      </td>
                      <td style={cell}>{p.weeklyDownloads.toLocaleString()}</td>
                      <td style={cell}>{p.license ?? "–"}</td>
                      <td style={{ ...cell, color: colors.dim }}>
                        {(p.description ?? "").slice(0, 140)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          ))}
        </>
      )}
    </StudioShell>
  );
}
