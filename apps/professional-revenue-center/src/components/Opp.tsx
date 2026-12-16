import Link from "next/link";
import { compText } from "@hl-bos/prc-core";
import { numOrNull, type Opp } from "@/lib/queries.ts";

export const label = (s: string) =>
  s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
export function OppCard({ o }: { o: Opp }) {
  const band = o.score_detail?.band;
  return (
    <article className="card opp">
      <div className="row">
        <Link href={`/opportunities/${o.id}`} className="title">
          {o.title}
        </Link>
        {o.fit_score !== null ? (
          <span className={`pill s-${band ?? "x"}`} title={band ? label(band) : ""}>
            {Math.round(Number(o.fit_score))}
          </span>
        ) : (
          <span className="pill s-x">unscored</span>
        )}
      </div>
      <div className="muted">
        {o.employer} · {o.work_mode === "unknown" ? "work mode unknown" : o.work_mode}
        {o.location ? ` · ${o.location}` : ""}
      </div>
      <div>{compText(numOrNull(o.comp_min), numOrNull(o.comp_max), o.comp_unit)}</div>
      <div className="tags">
        <span className="tag">{label(o.status)}</span>
        {o.verification_status !== "verified" ? (
          <span className="tag warn">
            {label(o.verification_status)} — verify first
          </span>
        ) : (
          <span className="tag ok">Verified</span>
        )}
        {o.priority === "high" || o.priority === "urgent" ? (
          <span className="tag hot">High priority</span>
        ) : null}
        {o.deadline ? (
          <span className="tag">Deadline {o.deadline.toISOString().slice(0, 10)}</span>
        ) : null}
      </div>
      {o.next_action ? <div className="next">Next: {o.next_action}</div> : null}
      <div className="row actions">
        {o.application_url ? (
          <a
            className="btn"
            href={o.application_url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open application ↗
          </a>
        ) : (
          <span className="muted">No application link on record</span>
        )}
        <Link className="btn alt" href={`/opportunities/${o.id}`}>
          Details
        </Link>
      </div>
    </article>
  );
}
