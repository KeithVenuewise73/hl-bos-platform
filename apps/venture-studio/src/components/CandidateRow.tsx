import { SHORT_LABEL, type BuildCandidate } from "@hl-bos/venture-studio";
import { Badge, colors } from "./ui";

const cell = {
  padding: "8px 10px",
  borderBottom: `1px solid ${colors.border}`,
  fontSize: 12.5,
  verticalAlign: "top",
} as const;

const dim = { color: colors.dim } as const;

/** One candidate: score, what HL-BOS has, advice, and (folded away) why. */
export function CandidateRow({ c }: { c: BuildCandidate }) {
  const r = c.repo;
  const lowest = c.dimensions.reduce<"low" | "medium" | "high">(
    (acc, d) =>
      d.confidence === "low" || acc === "low"
        ? "low"
        : d.confidence === "medium" || acc === "medium"
          ? "medium"
          : "high",
    "high",
  );
  const f = c.research?.candidate;

  return (
    <tr>
      <td style={{ ...cell, width: "30%" }}>
        <a
          href={r.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: colors.accent }}
        >
          {r.fullName}
        </a>
        <div style={dim}>{(r.description ?? "").slice(0, 110)}</div>
        <div style={{ ...dim, marginTop: 4 }}>
          ★ {r.stars.toLocaleString()} · demand {r.popularity ?? "–"}/100 (measured) ·{" "}
          {r.license ?? "no licence"}
        </div>
        {c.research ? (
          <div style={{ ...dim, marginTop: 4 }}>Market: {c.research.marketLabel}</div>
        ) : null}
      </td>
      <td style={{ ...cell, width: "22%" }}>
        <div style={{ fontSize: 20, fontWeight: 700 }}>{c.buildScore ?? "–"}</div>
        <div style={dim}>
          {c.scoredCount} of {c.totalDimensions} factors
          {c.research
            ? ` · researched ${c.research.researchedOn}`
            : " · not yet researched"}
        </div>
        <div style={dim}>confidence: {lowest}</div>
        <div style={{ ...dim, marginTop: 4 }}>
          {c.dimensions
            .map((d) => `${SHORT_LABEL[d.key] ?? d.label} ${d.score}`)
            .join(" · ")}
        </div>
      </td>
      <td style={{ ...cell, width: "16%" }}>
        {c.related.length === 0 ? (
          <span style={dim}>Nothing in HL-BOS&apos;s catalog matches</span>
        ) : (
          c.related.map((x) => (
            <div key={x.name}>
              {x.name} <span style={dim}>({x.maturity})</span>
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
        <div style={{ ...dim, marginTop: 4 }}>{c.advice.rationale}</div>
        {f?.cautions.map((x) => (
          <div key={x.text} style={{ color: colors.warn, marginTop: 4 }}>
            ⚠ {x.text}
          </div>
        ))}
        <details style={{ marginTop: 6 }}>
          <summary style={{ cursor: "pointer", color: colors.accent }}>
            Why these scores, with sources
          </summary>
          <div style={{ marginTop: 6 }}>
            {c.dimensions.map((d) => (
              <div key={d.key} style={{ marginBottom: 8 }}>
                <strong>
                  {SHORT_LABEL[d.key] ?? d.label}: {d.score}
                </strong>{" "}
                <span style={dim}>[{d.label.toLowerCase()}]</span>{" "}
                <span style={dim}>
                  (
                  {d.judgement
                    ? "judgement, no source"
                    : d.researched
                      ? "researched"
                      : d.status === "measured"
                        ? "measured"
                        : "estimated from data"}
                  , {d.confidence} confidence)
                </span>
                <div style={dim}>{d.basis}</div>
                {d.sources.slice(0, 4).map((s, i) => (
                  <div key={`${s.url}#${i}`}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: colors.accent }}
                    >
                      {s.title || s.url}
                    </a>{" "}
                    <span style={dim}>{s.supports.slice(0, 80)}</span>
                  </div>
                ))}
              </div>
            ))}
            {c.notResearched.length > 0 ? (
              <div style={dim}>
                Not scored: {c.notResearched.map((n) => n.label).join(", ")}.
              </div>
            ) : null}
            {f ? (
              <div style={{ marginTop: 8 }}>
                <strong>The project itself</strong>
                <div style={dim}>Maintainers: {f.maintainerStructure}</div>
                <div style={dim}>Commercial offering: {f.commercialOffering}</div>
                <div style={dim}>Funding: {f.funding}</div>
                <div style={dim}>Licence: {f.licenceNote}</div>
                <div style={dim}>Openness to a deal: {f.openness}</div>
              </div>
            ) : null}
          </div>
        </details>
      </td>
    </tr>
  );
}
