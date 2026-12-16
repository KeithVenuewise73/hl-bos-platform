import { notFound } from "next/navigation";
import { APPLICATION_STAGES, compText } from "@hl-bos/prc-core";
import { requireViewer } from "@/lib/session.ts";
import { getOpportunity, numOrNull } from "@/lib/queries.ts";
import {
  addCommunicationAction,
  dismissAction,
  saveOppNotesAction,
  setStatusAction,
  setVerificationAction,
} from "@/lib/actions.ts";
import { label } from "@/components/Opp.tsx";

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const v = await requireViewer(),
    { id } = await params;
  const r = await getOpportunity(v, id);
  if (!r) notFound();
  const { opp: o, comms, hist } = r,
    s = o.score_detail;
  return (
    <>
      <h1>{o.title}</h1>
      <p className="muted">
        {o.employer} · {o.work_mode}
        {o.location ? ` · ${o.location}` : ""} · {label(o.category)}
      </p>
      <div className="card">
        <b>{compText(numOrNull(o.comp_min), numOrNull(o.comp_max), o.comp_unit)}</b>
        <div className="tags">
          <span className="tag">{label(o.status)}</span>
          <span
            className={`tag ${o.verification_status === "verified" ? "ok" : "warn"}`}
          >
            {label(o.verification_status)}
          </span>
          {o.deadline ? (
            <span className="tag">
              Deadline {o.deadline.toISOString().slice(0, 10)}
            </span>
          ) : null}
        </div>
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
          {o.source_url ? (
            <a
              className="btn alt"
              href={o.source_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              View source ↗
            </a>
          ) : null}
        </div>
        <p className="muted">
          Nothing is ever submitted for you. Open the link and apply yourself.
        </p>
      </div>
      <form action={setStatusAction} className="card form">
        <input type="hidden" name="id" value={o.id} />
        <label>
          Status
          <select name="status" defaultValue={o.status}>
            {APPLICATION_STAGES.map((st) => (
              <option key={st} value={st}>
                {label(st)}
              </option>
            ))}
          </select>
        </label>
        <button className="btn">Update status</button>
      </form>
      <form action={setVerificationAction} className="card form">
        <input type="hidden" name="id" value={o.id} />
        <label>
          I have checked it myself: verification
          <select name="verification" defaultValue={o.verification_status}>
            {["unverified", "verified", "expired", "fraudulent"].map((x) => (
              <option key={x} value={x}>
                {label(x)}
              </option>
            ))}
          </select>
        </label>
        <button className="btn alt">Save verification</button>
      </form>
      {o.description ? (
        <div className="card">
          <h3>Description</h3>
          <p className="pre">{o.description}</p>
        </div>
      ) : null}
      <div className="card">
        <h3>
          Fit score {o.fit_score !== null ? Math.round(Number(o.fit_score)) : "—"}
          {s ? ` · ${label(s.band)}` : ""}
        </h3>
        {s ? (
          <>
            <p className="muted">
              Confidence {Math.round(s.confidence * 100)}% of the weighting could be
              assessed. Unknown items are not guessed.
            </p>
            {s.disqualifiers.length ? (
              <ul className="list err">
                {s.disqualifiers.map((d) => (
                  <li key={d}>Disqualifier: {d}</li>
                ))}
              </ul>
            ) : null}
            <ul className="list">
              {s.components.map((c) => (
                <li key={c.component}>
                  <b>{label(c.component)}</b> ({c.weight}%):{" "}
                  {c.score === null ? "unknown" : c.score} — {c.reason}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="muted">Not scored.</p>
        )}
      </div>
      <form action={saveOppNotesAction} className="card form">
        <input type="hidden" name="id" value={o.id} />
        <label>
          Next action
          <input
            name="next_action"
            defaultValue={o.next_action ?? ""}
            maxLength={500}
          />
        </label>
        <label>
          My notes
          <textarea name="notes" rows={4} defaultValue={o.notes ?? ""} />
        </label>
        <button className="btn alt">Save notes</button>
      </form>
      <div className="card">
        <h3>Recruiter &amp; communication log</h3>
        <form action={addCommunicationAction} className="form">
          <input type="hidden" name="opportunity_id" value={o.id} />
          <label>
            Direction
            <select name="direction">
              <option value="inbound">They contacted me</option>
              <option value="outbound">I contacted them</option>
              <option value="note">Note</option>
            </select>
          </label>
          <label>
            Channel
            <select name="channel">
              <option>email</option>
              <option>phone</option>
              <option>linkedin</option>
              <option>platform</option>
              <option>other</option>
            </select>
          </label>
          <label>
            Contact (name)
            <input name="contact" />
          </label>
          <label>
            What was said
            <textarea name="summary" required rows={3} maxLength={4000} />
          </label>
          <button className="btn">Add entry</button>
        </form>
        <ul className="list">
          {comms.map((c) => (
            <li key={c.id}>
              <b>{label(c.direction)}</b> {c.contact ? `· ${c.contact}` : ""}{" "}
              <span className="muted">
                {c.occurred_at.toISOString().slice(0, 16).replace("T", " ")}
              </span>
              <br />
              {c.summary}
            </li>
          ))}
        </ul>
      </div>
      <div className="card">
        <h3>History</h3>
        <ul className="list">
          {hist.map((h, i) => (
            <li key={i}>
              {h.from_status ? label(h.from_status) : "—"} → {label(h.to_status)}{" "}
              <span className="muted">
                {h.created_at.toISOString().slice(0, 16).replace("T", " ")}
              </span>
            </li>
          ))}
          {!hist.length ? <li className="muted">No status changes yet.</li> : null}
        </ul>
      </div>
      <form action={dismissAction}>
        <input type="hidden" name="id" value={o.id} />
        {o.dismissed_at ? (
          <>
            <input type="hidden" name="undo" value="1" />
            <button className="btn alt">Restore to inbox</button>
          </>
        ) : (
          <button className="btn danger">Dismiss — not for me</button>
        )}
      </form>
    </>
  );
}
