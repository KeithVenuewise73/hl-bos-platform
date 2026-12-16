import { requireViewer } from "@/lib/session.ts";
import { getPrefs, listCredentials } from "@/lib/queries.ts";
import { revokeCredentialAction, savePrefsAction } from "@/lib/actions.ts";
import { NOTIFICATION_CATEGORIES } from "@/lib/notification-categories.ts";
import { label } from "@/components/Opp.tsx";
import { CredentialForm } from "@/components/CredentialForm.tsx";

export default async function Settings() {
  const v = await requireViewer(),
    prefs = await getPrefs(v),
    creds = await listCredentials(v);
  const pref = (c: string) =>
    prefs.find((p) => p.category === c) ?? { in_app: true, email: false };
  const owner = ["owner", "admin"].includes(v.role);
  return (
    <>
      <h1>Settings</h1>
      <h2>Notifications</h2>
      <p className="muted">
        Your preferences are yours alone. In-app notifications work now. Email, push and
        digests are <b>not connected yet</b>: your email choices are saved and will only
        be used after email delivery is set up and your address is confirmed (
        {v.emailConfirmed ? "confirmed" : "not confirmed"}).
      </p>
      <form action={savePrefsAction} className="card form">
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>In-app</th>
              <th>Email</th>
            </tr>
          </thead>
          <tbody>
            {NOTIFICATION_CATEGORIES.map((c) => (
              <tr key={c}>
                <td>{label(c)}</td>
                <td>
                  <input
                    type="checkbox"
                    name={`in_${c}`}
                    defaultChecked={pref(c).in_app}
                    aria-label={`${label(c)} in-app`}
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    name={`em_${c}`}
                    defaultChecked={pref(c).email}
                    aria-label={`${label(c)} email`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button className="btn">Save</button>
      </form>
      {owner ? (
        <>
          <h2>Discovery credentials</h2>
          <p className="muted">
            A credential lets an authorized discovery worker submit opportunities to{" "}
            <b>your workspace only</b>. It is shown once. Treat it like a password.
          </p>
          <CredentialForm />
          <ul className="list">
            {creds.map((c) => (
              <li key={c.id} className="row">
                <span>
                  <b>{c.label}</b> ·{" "}
                  {c.revoked_at
                    ? "revoked"
                    : c.expires_at < new Date()
                      ? "expired"
                      : `expires ${c.expires_at.toISOString().slice(0, 10)}`}{" "}
                  ·{" "}
                  {c.last_used_at
                    ? `last used ${c.last_used_at.toISOString().slice(0, 16).replace("T", " ")}`
                    : "never used"}
                </span>
                {!c.revoked_at ? (
                  <form action={revokeCredentialAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <button className="btn danger">Revoke</button>
                  </form>
                ) : null}
              </li>
            ))}
            {!creds.length ? <li className="muted">No credentials issued.</li> : null}
          </ul>
        </>
      ) : null}
    </>
  );
}
