import Link from "next/link";
import { CONSULTING_STAGES, money } from "@hl-bos/prc-core";
import { requireViewer } from "@/lib/session.ts";
import { listEngagements } from "@/lib/queries.ts";
import { createEngagementAction } from "@/lib/actions.ts";
import { label } from "@/components/Opp.tsx";

export default async function Consulting() {
  const v = await requireViewer(),
    rows = await listEngagements(v);
  return (
    <>
      <h1>Expert consulting</h1>
      <p className="muted">
        Potential consultation revenue is not earned until the consultation is done and
        payment is recorded on Revenue.
      </p>
      {!rows.length ? <p className="card">No consulting engagements yet.</p> : null}
      <div className="board">
        {CONSULTING_STAGES.filter((s) => rows.some((r) => r.stage === s)).map((s) => (
          <section key={s} className="col">
            <h2>{label(s)}</h2>
            {rows
              .filter((r) => r.stage === s)
              .map((e) => (
                <article key={e.id} className="card">
                  <Link className="title" href={`/consulting/${e.id}`}>
                    {e.network}: {e.topic}
                  </Link>
                  <div className="muted">
                    {e.recruiter ? `Recruiter ${e.recruiter}` : "No recruiter recorded"}
                  </div>
                  <div>
                    {e.accepted_rate_cents
                      ? `Accepted ${money(Number(e.accepted_rate_cents))}/hour`
                      : e.proposed_rate_cents
                        ? `Proposed ${money(Number(e.proposed_rate_cents))}/hour`
                        : "No rate recorded"}
                  </div>
                </article>
              ))}
          </section>
        ))}
      </div>
      <details className="card">
        <summary>Add a consulting request</summary>
        <form action={createEngagementAction} className="form">
          <label>
            Expert network
            <input name="network" required />
          </label>
          <label>
            Topic
            <input name="topic" required />
          </label>
          <label>
            Recruiter
            <input name="recruiter" />
          </label>
          <label>
            Client (only as disclosed to you)
            <input name="client_description" />
          </label>
          <label>
            Proposed rate ($/hour)
            <input
              name="proposed_rate"
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
            />
          </label>
          <label>
            Accepted rate ($/hour)
            <input
              name="accepted_rate"
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
            />
          </label>
          <label>
            Compliance restrictions
            <textarea name="compliance_notes" rows={3} />
          </label>
          <label>
            Notes
            <textarea name="notes" rows={3} />
          </label>
          <p className="muted">
            Never record confidential client information or proprietary information from
            current or former employers.
          </p>
          <button className="btn">Add</button>
        </form>
      </details>
    </>
  );
}
