import {
  approveFactsAction,
  deleteResumeAction,
  removeFactAction,
  uploadResumeAction,
} from "@/lib/resume-actions.ts";
import { PdfInput } from "@/components/PdfInput.tsx";
import { factSuggestions, MAX_FACT } from "@/lib/resume.ts";
import type { resumeData } from "@/lib/resume-store.ts";

const RESULTS: Record<string, [boolean, string]> = {
  saved: [true, "Résumé saved."],
  "saved-no-text": [
    true,
    "Résumé saved. No text could be read from it (it may be a scan), so type your facts below.",
  ],
  deleted: [true, "Résumé deleted."],
  off: [false, "Not saved: résumé upload is not switched on yet."],
  empty: [false, "Choose a PDF file first."],
  "too-large": [false, "Not saved: the file is larger than 5 MB."],
  "not-pdf": [false, "Not saved: that file is not a PDF."],
  damaged: [false, "Not saved: the PDF looks incomplete or damaged."],
  encrypted: [
    false,
    "Not saved: the PDF is password protected. Save a copy without a password.",
  ],
  "too-complex": [
    false,
    "Not saved: the PDF is too complex to read safely. Export a simpler copy.",
  ],
  busy: [false, "Not saved: too many uploads right now. Try again in a few minutes."],
};

export function ResumePanel({
  data,
  result,
}: {
  data: Awaited<ReturnType<typeof resumeData>>;
  result?: string | undefined;
}) {
  if (!data)
    return (
      <section className="card" id="resume">
        <h2>Résumé</h2>
        <p className="notice">
          Résumé upload is not switched on yet. It needs an approved database update.
        </p>
      </section>
    );
  const { resume, facts } = data;
  const file = resume?.filename ? resume : null;
  const approved = new Set(facts.map((f) => f.fact));
  const suggestions = file?.extracted_text
    ? factSuggestions(file.extracted_text).filter((s) => !approved.has(s))
    : [];
  const message = result ? RESULTS[result] : undefined;
  return (
    <>
      <section className="card form" id="resume">
        <h2>Résumé</h2>
        <p className="muted">
          Private to your workspace. PDF, up to 5 MB. It is never sent to an employer or
          any outside service from here.
        </p>
        {message ? (
          <p
            className={`notice${message[0] ? "" : " err"}`}
            role={message[0] ? "status" : "alert"}
          >
            {message[1]}
          </p>
        ) : null}
        {file ? (
          <>
            <p className="file">
              <b>{file.filename}</b>
              <br />
              <span className="muted">
                Version {file.version} · uploaded{" "}
                {file.uploaded_at?.toISOString().slice(0, 16).replace("T", " ")} UTC ·{" "}
                {Math.max(1, Math.round((file.size ?? 0) / 1024))} KB
              </span>
            </p>
            <div className="row actions">
              <a className="btn" href="/profile/resume" target="_blank" rel="noopener">
                Preview
              </a>
              <a className="btn alt" href="/profile/resume?download=1">
                Download
              </a>
            </div>
          </>
        ) : (
          <p>No résumé on file.</p>
        )}
        <form action={uploadResumeAction} className="form">
          <label>
            {file ? "Replace with a new PDF" : "Choose your résumé PDF"}
            <PdfInput />
          </label>
          <button className="btn">{file ? "Replace résumé" : "Upload résumé"}</button>
        </form>
        {file ? (
          <form action={deleteResumeAction} className="form">
            <label className="check">
              <input type="checkbox" name="confirmed" value="yes" required />{" "}
              Permanently remove this file (facts you approved are kept)
            </label>
            <button className="btn danger">Delete résumé</button>
          </form>
        ) : null}
      </section>
      <section className="card form" id="facts">
        <h2>Approved facts</h2>
        <p className="muted">
          Cover letters and the fit check on each opportunity use only what is listed
          here. The numeric fit score does not read your résumé or these facts.
        </p>
        <ul className="list">
          {facts.map((f) => (
            <li key={f.id}>
              {f.fact}
              {f.resume_version && f.resume_version !== file?.version ? (
                <span className="tag warn">From an earlier résumé: check it</span>
              ) : null}
              <form action={removeFactAction}>
                <input type="hidden" name="id" value={f.id} />
                <button className="btn alt" aria-label={`Remove fact: ${f.fact}`}>
                  Remove
                </button>
              </form>
            </li>
          ))}
          {!facts.length ? <li className="muted">None approved yet.</li> : null}
        </ul>
        {suggestions.length ? (
          <form action={approveFactsAction} className="form">
            <h3>Found in your résumé: tick only what is correct</h3>
            <input type="hidden" name="version" value={file!.version} />
            {suggestions.map((s) => (
              <label className="check" key={s}>
                <input type="checkbox" name="fact" value={s} /> {s}
              </label>
            ))}
            <button className="btn">Approve ticked facts</button>
          </form>
        ) : null}
        <form action={approveFactsAction} className="form">
          <label>
            Add an accomplishment in your own words
            <textarea name="fact" rows={3} maxLength={MAX_FACT} required />
          </label>
          <button className="btn alt">Add fact</button>
        </form>
      </section>
    </>
  );
}
