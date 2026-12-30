import { draftLetterAction, saveLetterAction } from "@/lib/resume-actions.ts";
import { aiDraftAction } from "@/lib/ai-draft-actions.ts";
import { draftProvider } from "@/lib/ai-draft.ts";
import { isApproved, statedWithdrawn, withdrawnFacts } from "@/lib/review.ts";
import type { resumeData } from "@/lib/resume-store.ts";

const PROBLEMS: Record<string, string> = {
  letter: "Saved, but not approved. Tick the box below to approve it.",
  unticked: "Saved, but not approved. Tick the box below to approve it.",
  stale:
    "Saved, but not approved: your facts or résumé changed while this page was open. Check again.",
  withdrawn: "Saved, but not approved: it still states a fact you removed.",
  recheck: "Saved, but not approved. Tick both boxes after comparing with your facts.",
  conflict:
    "Not saved: this letter was changed somewhere else. The latest version is shown.",
  "draft-stale":
    "Nothing was drafted: your facts or résumé changed while this page was open.",
  "draft-conflict":
    "Nothing was replaced: this letter was changed somewhere else. It is kept as shown.",
  "ai-consent": "Nothing was drafted: tick the consent box first.",
  "ai-budget": "Nothing was drafted: the drafting budget does not allow it.",
  "ai-rejected":
    "The draft contained statements your approved facts do not support, so it was discarded.",
  "ai-failed": "The drafting service failed. Nothing was changed.",
};

export function LetterPanel({
  data,
  opportunityId,
  problem,
}: {
  problem?: string | undefined;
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
  const current = facts.map((x) => x.fact);
  const stated = letter ? statedWithdrawn(letter.body, letter.facts_used, current) : [];
  const gone = letter ? withdrawnFacts(letter.facts_used, current) : [];
  const approvedNow = !!letter && isApproved(letter, data.basis);
  const lapsed = !!letter?.approved_at && !approvedNow;
  const recheck = !approvedNow && (!!changed || gone.length > 0);
  const provider = draftProvider();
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
          {problem && PROBLEMS[problem] ? (
            <p className="notice err" role="alert">
              {PROBLEMS[problem]}
            </p>
          ) : null}
          {lapsed ? (
            <p className="notice">
              Your approved facts or résumé changed since you approved this letter.
              Check it again and re-approve.
            </p>
          ) : changed && recheck ? (
            <p className="notice">
              Your résumé changed after this letter was drafted. Check the facts again.
            </p>
          ) : null}
          {stated.length ? (
            <p className="notice">
              This letter still states a fact you have removed. Edit it out or draft
              again.
            </p>
          ) : gone.length ? (
            <p className="notice">
              You removed a fact this letter was drafted from. Make sure no rewording of
              it remains.
            </p>
          ) : null}
          <form action={saveLetterAction} className="form">
            <input type="hidden" name="id" value={opportunityId} />
            <input type="hidden" name="basis" value={data.basis} />
            <input type="hidden" name="revision" value={letter.revision} />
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
            <p>
              {approvedNow ? (
                <span className="tag ok">Approved by you</span>
              ) : (
                <span className="tag warn">Draft: not approved</span>
              )}
            </p>
            <label className="check">
              <input type="checkbox" name="reviewed" value="yes" /> I checked every
              statement in this letter and it is true.
            </label>
            {recheck ? (
              <label className="check">
                <input type="checkbox" name="rechecked" value="yes" /> I compared it
                with my current facts and removed anything I have withdrawn.
              </label>
            ) : null}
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
      {facts.length && provider ? (
        <form action={aiDraftAction} className="form">
          <input type="hidden" name="id" value={opportunityId} />
          <input type="hidden" name="basis" value={data.basis} />
          <input type="hidden" name="revision" value={letter?.revision ?? ""} />
          <label className="check">
            <input type="checkbox" name="consent" value="yes" required /> Use{" "}
            {provider.label}. It receives the job title, employer and my approved facts
            with contact details removed.
          </label>
          {letter ? (
            <label className="check">
              <input type="checkbox" name="replace" value="yes" required /> Replace the
              letter above, including my edits
            </label>
          ) : null}
          <button className="btn alt">Draft with {provider.label}</button>
        </form>
      ) : null}
      {facts.length ? (
        <form action={draftLetterAction} className="form">
          <input type="hidden" name="id" value={opportunityId} />
          <input type="hidden" name="basis" value={data.basis} />
          <input type="hidden" name="revision" value={letter?.revision ?? ""} />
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
