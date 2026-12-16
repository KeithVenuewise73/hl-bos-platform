import Link from "next/link";
import { APPLICATION_STAGES, STAGE_GROUPS } from "@hl-bos/prc-core";
import { requireViewer } from "@/lib/session.ts";
import { listOpportunities } from "@/lib/queries.ts";
import { OppCard, label } from "@/components/Opp.tsx";

export default async function Pipeline({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const v = await requireViewer(),
    sp = await searchParams;
  const rows = await listOpportunities(v, {
    statuses: APPLICATION_STAGES.filter(
      (s) => !(STAGE_GROUPS.inbox as readonly string[]).includes(s),
    ),
  });
  const stages = APPLICATION_STAGES.filter((s) => rows.some((r) => r.status === s));
  const table = sp["view"] === "table";
  return (
    <>
      <h1>Application pipeline</h1>
      <p className="muted">
        <Link href="/pipeline">Board</Link> ·{" "}
        <Link href="/pipeline?view=table">Table</Link> · New discoveries wait in{" "}
        <Link href="/discover">Discover</Link> until you move them forward.
      </p>
      {!rows.length ? (
        <p className="card">
          Nothing in the pipeline yet. Open an opportunity in Discover and change its
          status to start tracking it.
        </p>
      ) : null}
      {table ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Employer</th>
                <th>Title</th>
                <th>Stage</th>
                <th>Deadline</th>
                <th>Next</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td>{o.employer}</td>
                  <td>
                    <Link href={`/opportunities/${o.id}`}>{o.title}</Link>
                  </td>
                  <td>{label(o.status)}</td>
                  <td>{o.deadline?.toISOString().slice(0, 10) ?? ""}</td>
                  <td>{o.next_action ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="board">
          {stages.map((s) => (
            <section key={s} className="col">
              <h2>
                {label(s)}{" "}
                <span className="muted">
                  {rows.filter((r) => r.status === s).length}
                </span>
              </h2>
              {rows
                .filter((r) => r.status === s)
                .map((o) => (
                  <OppCard key={o.id} o={o} />
                ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
