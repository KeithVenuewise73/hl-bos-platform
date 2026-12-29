import { draftLetterAction, saveLetterAction } from "@/lib/resume-actions.ts";
import type { resumeData } from "@/lib/resume-store.ts";

export function LetterPanel({
  data,
  opportunityId,
  unticked,
}: {
  unticked: boolean;
  data: Awaited<ReturnType<typeof resumeData>>;
  opportunityId: string;
}) {
  if (!data)
    return (
      <p className="notice">
        Saved cover letters are not switched on yet. They need an approved database
        update.
      </p>
    );
  const { resume, facts, letter } = data;
  const file = resume?.filename ? resume : null;
  const changed = letter && letter.resume_version !== (file?.version ?? null);
  const approved = new Set(facts.map((x) => x.fact));
  const withdrawn = letter?.facts_used.some(
    (x) => !approved.has(x) && letter.body.includes(x),
  );
  return (
    <div className="form">
      <h3>Cover letter</h3>
      <p className="muted">
        {file ? (
          <>
            Résumé on file: <b>{file.filename}</b> (version {file.version}).{" "}
            <a href="/profile/resume" target="_blank" rel="noopener">
              Preview
            </a>
            {" · "}
            <a href="/profile/resume?download=1">Download to attach</a>
          </>
        ) : (
          <>
            No résumé on file. <a href="/profile#resume">Upload one</a>.
          </>
        )}
      </p>
      {letter ? (
        <>
          {changed ? (
            <p className="notice">
              Your résumé changed after this letter was drafted or approved. Check the
              facts again.
            </p>
          ) : null}
          {withdrawn ? (
            <p className="notice">
              This letter still states a fact you have removed. Edit it out or draft
              again.
            </p>
          ) : null}
          <form action={saveLetterAction} className="form">
            <input type="hidden" name="id" value={opportunityId} />
            <label>
              Your letter (edit freely)
              <textarea
                key={letter.updated_at.toISOString()}
                name="body"
                rows={16}
                maxLength={6000}
                defaultValue={letter.body}
                required
              />
            </label>
            {unticked ? (
              <p className="notice err" role="alert">
                Saved, but not approved. Tick the box below to approve it.
              </p>
            ) : null}
            <p>
              {letter.approved_at && !changed ? (
                <span className="tag ok">Approved by you</span>
              ) : (
                <span className="tag warn">Draft: not approved</span>
              )}
            </p>
            <label className="check">
              <input type="checkbox" name="reviewed" value="yes" /> I checked every
              statement in this letter and it is true.
            </label>
            <div className="row actions">
              <button className="btn alt" name="intent" value="save">
                Save draft
              </button>
              <button className="btn" name="intent" value="approve">
                Save and approve
              </button>
            </div>
          </form>
          <details>
            <summary>Facts used in the first draft</summary>
            <ul className="list">
              {letter.facts_used.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </details>
        </>
      ) : null}
      {facts.length ? (
        <form action={draftLetterAction} className="form">
          <input type="hidden" name="id" value={opportunityId} />
          {letter ? (
            <label className="check">
              <input type="checkbox" name="replace" value="yes" required /> Replace the
              letter above, including my edits
            </label>
          ) : null}
          <button className={letter ? "btn alt" : "btn"}>
            {letter ? "Draft again" : "Draft a cover letter"}
          </button>
          <span className="muted">
            Assembled from your approved facts that best match this listing. No AI
            service is used and nothing is sent.
          </span>
        </form>
      ) : (
        <p>
          <a href="/profile#facts">Approve at least one fact</a> to draft a cover
          letter.
        </p>
      )}
    </div>
  );
}
