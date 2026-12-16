import { requireViewer } from "@/lib/session.ts";
import { listBatches } from "@/lib/queries.ts";
import { ImportForm } from "@/components/ImportForm.tsx";

export default async function ImportPage() {
  const v = await requireViewer(),
    batches = await listBatches(v);
  return (
    <>
      <h1>Import opportunities</h1>
      <p className="muted">
        Paste a JSON array (v1 records or WNY Job Scan rows) or CSV with a header row.
        Always Preview first: nothing is saved until you press Import. Duplicates are
        skipped.
      </p>
      <ImportForm />
      <h2>Recent batches</h2>
      <ul className="list">
        {batches.map((b) => (
          <li key={b.id}>
            <b>{b.label ?? b.source}</b>{" "}
            <span className="muted">
              {b.created_at.toISOString().slice(0, 16).replace("T", " ")}
            </span>{" "}
            — {b.accepted} new, {b.duplicates} duplicates, {b.rejected} rejected
          </li>
        ))}
        {!batches.length ? <li className="muted">No imports yet.</li> : null}
      </ul>
    </>
  );
}
