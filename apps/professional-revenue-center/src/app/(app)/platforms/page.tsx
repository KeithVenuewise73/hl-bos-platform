import { requireViewer } from "@/lib/session.ts";
import { listPlatforms } from "@/lib/queries.ts";
import { savePlatformAction } from "@/lib/actions.ts";
import { label } from "@/components/Opp.tsx";

const REG = [
  "not_registered",
  "registered",
  "profile_complete",
  "assessment_pending",
  "active",
  "rejected",
];
export default async function Platforms() {
  const v = await requireViewer(),
    rows = await listPlatforms(v);
  return (
    <>
      <h1>Platform directory</h1>
      <p className="muted">
        Your own registration progress per platform. Every entry starts unverified:
        confirm a platform is legitimate before you give it personal information.
        Websites are only what you enter.
      </p>
      {rows.map((p) => (
        <details key={p.id} className="card">
          <summary>
            <b>{p.name}</b> · {label(p.category)} ·{" "}
            <span className="tag">{label(p.registration_status)}</span>{" "}
            {p.legitimacy !== "verified" ? (
              <span className="tag warn">{label(p.legitimacy)}</span>
            ) : (
              <span className="tag ok">Verified</span>
            )}{" "}
            {p.opp_count ? (
              <span className="tag">{p.opp_count} opportunities</span>
            ) : null}
          </summary>
          <form action={savePlatformAction} className="form">
            <input type="hidden" name="id" value={p.id} />
            <label>
              Registration
              <select name="registration_status" defaultValue={p.registration_status}>
                {REG.map((r) => (
                  <option key={r} value={r}>
                    {label(r)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Legitimacy (my check)
              <select name="legitimacy" defaultValue={p.legitimacy}>
                {["unverified", "verified", "suspect"].map((r) => (
                  <option key={r} value={r}>
                    {label(r)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Website
              <input
                name="website"
                type="url"
                defaultValue={p.website ?? ""}
                placeholder="https://…"
              />
            </label>
            <label>
              Notes (pay model, assessments, restrictions)
              <textarea name="notes" rows={3} defaultValue={p.notes ?? ""} />
            </label>
            <button className="btn alt">Save</button>
            {p.last_reviewed_on ? (
              <p className="muted">
                Last reviewed {p.last_reviewed_on.toISOString().slice(0, 10)}
              </p>
            ) : null}
          </form>
        </details>
      ))}
    </>
  );
}
