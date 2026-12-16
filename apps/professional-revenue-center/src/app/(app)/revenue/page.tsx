import { money, summarize, groupBy, REVENUE_STATUSES } from "@hl-bos/prc-core";
import { requireViewer } from "@/lib/session.ts";
import { getProfile, listRevenue, toRecords } from "@/lib/queries.ts";
import {
  addRevenueAction,
  deleteRevenueAction,
  setRevenueStatusAction,
} from "@/lib/actions.ts";
import { label } from "@/components/Opp.tsx";

export default async function Revenue() {
  const v = await requireViewer(),
    rows = await listRevenue(v),
    recs = toRecords(rows),
    s = summarize(recs),
    prof = await getProfile(v);
  const streams = groupBy(recs, "stream"),
    target = prof?.revenue_target_cents ? Number(prof.revenue_target_cents) : null;
  return (
    <>
      <h1>Revenue</h1>
      <div className="tiles">
        <div className="tile potential">
          <b>{money(s.potentialCents)}</b>
          <span>Potential — projected, not income</span>
        </div>
        <div className="tile">
          <b>{money(s.contractedCents)}</b>
          <span>Contracted</span>
        </div>
        <div className="tile">
          <b>{money(s.earnedCents)}</b>
          <span>Earned (incl. invoiced &amp; received)</span>
        </div>
        <div className="tile">
          <b>{money(s.outstandingCents)}</b>
          <span>Outstanding</span>
        </div>
        <div className="tile">
          <b>{money(s.receivedCents)}</b>
          <span>Received</span>
        </div>
        <div className="tile">
          <b>
            {s.avgRealizedHourlyCents === null ? "—" : money(s.avgRealizedHourlyCents)}
          </b>
          <span>Avg realized $/hour</span>
        </div>
      </div>
      {target ? (
        <p>
          Target {money(target)}: received {money(s.receivedCents)} (
          {Math.round((s.receivedCents / target) * 100)}%). Potential and contracted are
          excluded.
        </p>
      ) : (
        <p className="muted">Set a revenue target on your Profile.</p>
      )}
      <h2>By stream</h2>
      {Object.keys(streams).length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Stream</th>
                <th>Potential</th>
                <th>Earned</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(streams).map(([k, x]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{money(x.potentialCents)}</td>
                  <td>{money(x.earnedCents)}</td>
                  <td>{money(x.receivedCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted">No revenue records yet.</p>
      )}
      <details className="card" open={!rows.length}>
        <summary>Record revenue</summary>
        <form action={addRevenueAction} className="form">
          <label>
            Stream
            <select name="stream">
              {[
                "W-2 employment",
                "1099 AI contract",
                "Expert consultation",
                "Independent consulting",
                "Driver recruitment",
                "Project contract",
                "Other",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select name="status">
              {REVENUE_STATUSES.map((x) => (
                <option key={x} value={x}>
                  {label(x)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Amount ($)
            <input
              name="amount"
              type="number"
              step="0.01"
              min="0"
              required
              inputMode="decimal"
            />
          </label>
          <label>
            Date
            <input name="date" type="date" required />
          </label>
          <label>
            Platform
            <input name="platform" />
          </label>
          <label>
            Client
            <input name="client" />
          </label>
          <label>
            Hours
            <input name="hours" type="number" step="0.25" min="0" />
          </label>
          <label>
            Note
            <input name="note" />
          </label>
          <button className="btn">Save</button>
        </form>
      </details>
      <h2>Records</h2>
      <ul className="list">
        {rows.map((r) => (
          <li key={r.id} className="row">
            <span>
              <b>{money(Number(r.amount_cents))}</b> · {r.stream}
              {r.platform ? ` · ${r.platform}` : ""}{" "}
              <span className="muted">{r.occurred_on}</span>{" "}
              {r.note ? <span className="muted">— {r.note}</span> : null}
            </span>
            <form action={setRevenueStatusAction} className="inline">
              <input type="hidden" name="id" value={r.id} />
              <select name="status" defaultValue={r.status} aria-label="Status">
                {REVENUE_STATUSES.map((x) => (
                  <option key={x} value={x}>
                    {label(x)}
                  </option>
                ))}
              </select>
              <button className="btn alt">Set</button>
            </form>
            <form action={deleteRevenueAction}>
              <input type="hidden" name="id" value={r.id} />
              <button className="ghost" aria-label="Delete record">
                Delete
              </button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
