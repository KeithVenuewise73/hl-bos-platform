import { assessFit, familiesFor } from "@/lib/fit.ts";

const STATUS = {
  related: ["ok", "Related fact found"],
  check: ["warn", "Check this yourself"],
  gap: ["warn", "No approved fact found"],
} as const;

export function FitPanel(a: {
  kind: string;
  title: string;
  description: string | null;
  verification: string;
  /** Null while résumé facts are not switched on. */
  facts: readonly string[] | null;
}) {
  const families = familiesFor(a.kind, a.title);
  const rows = a.facts ? assessFit({ description: a.description, facts: a.facts }) : [];
  return (
    <section className="card" id="fit">
      <h2>Fit against your approved facts</h2>
      <div className="tags">
        {families.map((f) => (
          <span className="tag" key={f}>
            {f}
          </span>
        ))}
        <span className={`tag ${a.verification === "verified" ? "ok" : "warn"}`}>
          {a.verification === "verified"
            ? "Listing verified by you"
            : "Listing not verified"}
        </span>
      </div>
      <p className="muted">
        Matched by shared words, not by AI. A match is a fact worth reading, not proof
        that you qualify; a gap may only mean the fact is not listed yet.
      </p>
      {!a.facts ? (
        <p>Résumé facts are not switched on yet.</p>
      ) : !rows.length ? (
        <p>
          This listing states no requirements that can be read from its description.
        </p>
      ) : (
        <>
          <p>
            <b>
              {rows.filter((r) => r.status === "related").length} of {rows.length}
            </b>{" "}
            requirements have a related fact.
          </p>
          <ul className="list">
            {rows.map((r) => (
              <li key={r.text}>
                <span className={`tag ${STATUS[r.status][0]}`}>
                  {STATUS[r.status][1]}
                </span>{" "}
                {r.text}
                {r.facts.map((f) => (
                  <div className="muted" key={f}>
                    Your fact: {f}
                  </div>
                ))}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
