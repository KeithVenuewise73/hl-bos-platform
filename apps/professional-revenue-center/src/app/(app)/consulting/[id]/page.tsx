import { notFound } from "next/navigation";
import { CONSULTING_STAGES, money } from "@hl-bos/prc-core";
import { requireViewer } from "@/lib/session.ts";
import { getEngagement } from "@/lib/queries.ts";
import {
  addCommunicationAction,
  saveEngagementAction,
  setEngagementStageAction,
} from "@/lib/actions.ts";
import { label } from "@/components/Opp.tsx";

const dollars = (c: string | null) => (c === null ? "" : String(Number(c) / 100));
export default async function Engagement({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const v = await requireViewer(),
    { id } = await params,
    r = await getEngagement(v, id);
  if (!r) notFound();
  const { e, comms, hist } = r;
  const hours = (m: number | null) => (m ? m / 60 : null);
  const rate = e.accepted_rate_cents ? Number(e.accepted_rate_cents) : null;
  const pot =
    rate && e.est_minutes_min && e.est_minutes_max
      ? [
          Math.round((rate * e.est_minutes_min) / 60),
          Math.round((rate * e.est_minutes_max) / 60),
        ]
      : null;
  return (
    <>
      <h1>
        {e.network}: {e.topic}
      </h1>
      <p className="muted">
        {e.recruiter ? `Recruiter: ${e.recruiter}` : "No recruiter recorded"}
        {e.user_reported_on
          ? ` · user-reported ${e.user_reported_on.toISOString().slice(0, 10)}`
          : ""}
      </p>
      <div className="card">
        <span className="tag">{label(e.stage)}</span>
        {pot ? (
          <p>
            Potential revenue {money(pot[0]!)}–{money(pot[1]!)}{" "}
            <span className="muted">(not booked, not earned)</span>
          </p>
        ) : null}
        {e.client_description ? (
          <p>
            <b>Client:</b> {e.client_description}
          </p>
        ) : null}
        {e.compliance_notes ? (
          <p className="notice">
            <b>Compliance:</b> {e.compliance_notes}
          </p>
        ) : null}
        {e.notes ? <p className="pre">{e.notes}</p> : null}
      </div>
      <form action={setEngagementStageAction} className="card form">
        <input type="hidden" name="id" value={e.id} />
        <label>
          Stage
          <select name="stage" defaultValue={e.stage}>
            {CONSULTING_STAGES.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </label>
        <button className="btn">Update stage</button>
      </form>
      <form action={saveEngagementAction} className="card form">
        <input type="hidden" name="id" value={e.id} />
        <label>
          Recruiter
          <input name="recruiter" defaultValue={e.recruiter ?? ""} />
        </label>
        <label>
          Proposed rate ($/hour)
          <input
            name="proposed_rate"
            type="number"
            step="any"
            defaultValue={dollars(e.proposed_rate_cents)}
          />
        </label>
        <label>
          Accepted rate ($/hour)
          <input
            name="accepted_rate"
            type="number"
            step="any"
            defaultValue={dollars(e.accepted_rate_cents)}
          />
        </label>
        <label>
          Actual billable minutes
          <input
            name="actual_minutes"
            type="number"
            defaultValue={e.actual_billable_minutes ?? ""}
          />
        </label>
        <label>
          Notes
          <textarea name="notes" rows={4} defaultValue={e.notes ?? ""} />
        </label>
        <button className="btn alt">Save</button>
        {hours(e.actual_billable_minutes) !== null ? (
          <p className="muted">Billable: {hours(e.actual_billable_minutes)} h</p>
        ) : null}
      </form>
      <div className="card">
        <h3>Communication log</h3>
        <form action={addCommunicationAction} className="form">
          <input type="hidden" name="engagement_id" value={e.id} />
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
            Contact
            <input name="contact" />
          </label>
          <label>
            What was said
            <textarea name="summary" required rows={3} />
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
        <h3>Stage history</h3>
        <ul className="list">
          {hist.map((h, i) => (
            <li key={i}>
              {h.from_stage ? label(h.from_stage) : "—"} → {label(h.to_stage)}{" "}
              <span className="muted">
                {h.created_at.toISOString().slice(0, 16).replace("T", " ")}
              </span>
            </li>
          ))}
          {!hist.length ? <li className="muted">No stage changes yet.</li> : null}
        </ul>
      </div>
    </>
  );
}
