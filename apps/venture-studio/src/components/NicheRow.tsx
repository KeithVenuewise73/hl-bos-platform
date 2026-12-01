import {
  SHORT_LABEL,
  type OssCoverage,
  type ScoredNiche,
} from "@hl-bos/venture-studio";
import { Badge, colors } from "./ui";

const cell = {
  padding: "8px 10px",
  borderBottom: `1px solid ${colors.border}`,
  fontSize: 12.5,
  verticalAlign: "top",
} as const;
const dim = { color: colors.dim } as const;

/** One market-side niche: the problem, the evidence, the score, what already exists. */
export function NicheRow({
  s,
  oss,
}: {
  s: ScoredNiche;
  /** Undefined when no discovery results are on this computer. */
  oss: OssCoverage | undefined;
}) {
  const n = s.niche;
  const price = n.factors.revenue_potential.observedPrices ?? [];
  const comps = n.factors.competitive_pressure.competitors ?? [];
  return (
    <tr>
      <td style={{ ...cell, width: "30%" }}>
        <strong>{n.label}</strong>
        <div style={dim}>Buyer: {n.buyer}</div>
        <div style={{ marginTop: 4 }}>{n.productConcept}</div>
        <div style={{ ...dim, marginTop: 4 }}>Gap: {n.gap}</div>
      </td>
      <td style={{ ...cell, width: "18%" }}>
        <div style={{ fontSize: 20, fontWeight: 700 }}>{s.score ?? "–"}</div>
        <div style={dim}>
          {s.scoredCount} of {s.totalDimensions} factors
        </div>
        {s.comparable ? null : (
          <div style={{ color: colors.warn }}>
            Ranked lower: too few factors scored to compare fairly
          </div>
        )}
        <div style={{ ...dim, marginTop: 4 }}>
          {s.dimensions
            .map((d) => `${SHORT_LABEL[d.key] ?? d.label} ${d.score}`)
            .join(" · ")}
        </div>
      </td>
      <td style={{ ...cell, width: "18%" }}>
        {comps.length > 0 ? (
          <div>
            <span style={dim}>Competitors: </span>
            {comps.slice(0, 4).map((c, i) => (
              <span key={`${c.url}#${i}`}>
                {i > 0 ? ", " : ""}
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: colors.accent }}
                >
                  {c.name}
                </a>
              </span>
            ))}
          </div>
        ) : null}
        {price.length > 0 ? (
          <div style={{ marginTop: 4 }}>
            <span style={dim}>Prices seen: </span>
            {price
              .slice(0, 3)
              .map((p) => `${p.vendor} ${p.price} ${p.unit}`.trim())
              .join("; ")}
          </div>
        ) : null}
      </td>
      <td style={{ ...cell, width: "16%" }}>
        <div>
          <span style={dim}>Open source: </span>
          {oss === undefined ? (
            <span style={dim}>no search results on this computer</span>
          ) : oss.top.length === 0 ? (
            "none found in the search"
          ) : (
            <>
              {oss.total.toLocaleString()} related
              {oss.top.map((m) => (
                <div key={m.url}>
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: colors.accent }}
                  >
                    {m.fullName}
                  </a>{" "}
                  <span style={dim}>
                    ★{m.stars.toLocaleString()} · {m.license ?? "no licence"}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
        <div style={{ marginTop: 4 }}>
          <span style={dim}>HL-BOS has: </span>
          {s.related.length === 0
            ? "nothing matching"
            : s.related.map((r) => `${r.name} (${r.maturity})`).join(", ")}
        </div>
      </td>
      <td style={cell}>
        <Badge
          tone={
            s.advice.recommendation === "build"
              ? "good"
              : s.advice.recommendation === "partner"
                ? "accent"
                : "neutral"
          }
        >
          {s.advice.recommendation}
        </Badge>
        <div style={{ ...dim, marginTop: 4 }}>{s.advice.rationale}</div>
        <details style={{ marginTop: 6 }}>
          <summary style={{ cursor: "pointer", color: colors.accent }}>
            The evidence, and why these scores
          </summary>
          <div style={{ marginTop: 6 }}>
            <strong>Pain evidence</strong>
            {n.painEvidence.map((p) => (
              <div key={p.url + p.claim} style={{ marginBottom: 4 }}>
                <span style={dim}>[{p.type.replace(/_/g, " ")}]</span> {p.claim}{" "}
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: colors.accent }}
                >
                  source
                </a>
              </div>
            ))}
            <div style={{ ...dim, marginTop: 6 }}>Legal: {n.compliance}</div>
            <div style={{ marginTop: 8 }}>
              {s.dimensions.map((d) => (
                <div key={d.key} style={{ marginBottom: 8 }}>
                  <strong>
                    {SHORT_LABEL[d.key] ?? d.label}: {d.score}
                  </strong>{" "}
                  <span style={dim}>
                    [{d.label.toLowerCase()}] (
                    {d.judgement
                      ? "judgement, no source"
                      : d.researched
                        ? "researched"
                        : d.status === "measured"
                          ? "measured"
                          : "estimated"}
                    , {d.confidence} confidence)
                  </span>
                  <div style={dim}>{d.basis}</div>
                  {d.sources.slice(0, 4).map((x, i) => (
                    <div key={`${x.url}#${i}`}>
                      <a
                        href={x.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: colors.accent }}
                      >
                        {x.title || x.url}
                      </a>{" "}
                      <span style={dim}>{x.supports.slice(0, 80)}</span>
                    </div>
                  ))}
                </div>
              ))}
              <div style={dim}>
                Not scored: {s.notScored.map((x) => x.label).join(", ")}
                {s.notScored.some((x) => x.key === "acquisition_suitability")
                  ? " (acquisition does not apply: there is no existing project)"
                  : ""}
                .
              </div>
            </div>
          </div>
        </details>
      </td>
    </tr>
  );
}
