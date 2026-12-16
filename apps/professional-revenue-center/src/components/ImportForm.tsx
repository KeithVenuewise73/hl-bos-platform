"use client";
import { useActionState, useState } from "react";
import { importAction, type ImportState } from "@/lib/actions.ts";

export function ImportForm() {
  const [s, act, pending] = useActionState<ImportState, FormData>(importAction, {});
  // Controlled: React clears uncontrolled fields after a form action, which would lose the pasted data between Preview and Import.
  const [format, setFormat] = useState("json"),
    [label, setLabel] = useState(""),
    [data, setData] = useState("");
  return (
    <form action={act} className="card form">
      <label>
        Format
        <select
          name="format"
          value={format}
          onChange={(e) => setFormat(e.target.value)}
        >
          <option value="json">JSON</option>
          <option value="csv">CSV</option>
        </select>
      </label>
      <label>
        Batch label
        <input
          name="label"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. WNY scan 2026-12-17"
        />
      </label>
      <label>
        Data
        <textarea
          name="data"
          rows={10}
          required
          spellCheck={false}
          value={data}
          onChange={(e) => setData(e.target.value)}
        />
      </label>
      <div className="row">
        <button className="btn alt" name="intent" value="preview" disabled={pending}>
          Preview
        </button>
        <button className="btn" name="intent" value="commit" disabled={pending}>
          Import
        </button>
      </div>
      {s.error ? <p className="notice err">{s.error}</p> : null}
      {s.counts ? (
        <p className={`notice ${s.committed ? "ok" : ""}`}>
          {s.committed ? "Imported. " : "Preview only — nothing saved. "}
          {s.counts.accepted} new · {s.counts.duplicate} duplicates ·{" "}
          {s.counts.rejected} rejected
        </p>
      ) : null}
      {s.report?.length ? (
        <ul className="list">
          {s.report.map((r) => (
            <li key={r.index}>
              Row {r.index}: {r.detail}
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
