import Link from "next/link";
import { requireViewer } from "@/lib/session.ts";
import { listNotifications } from "@/lib/queries.ts";
import { markReadAction } from "@/lib/actions.ts";

export default async function Notifications() {
  const v = await requireViewer(),
    rows = await listNotifications(v);
  return (
    <>
      <h1>Notifications</h1>
      <form action={markReadAction}>
        <button className="btn alt">Mark all read</button>
      </form>
      <ul className="list">
        {rows.map((n) => (
          <li key={n.id} className={n.read_at ? "muted" : ""}>
            {n.link ? <Link href={n.link}>{n.title}</Link> : n.title}{" "}
            <span className="muted">
              {n.created_at.toISOString().slice(0, 16).replace("T", " ")}
            </span>
          </li>
        ))}
        {!rows.length ? <li className="muted">Nothing yet.</li> : null}
      </ul>
    </>
  );
}
