import Link from "next/link";
import {
  DASHBOARD_SECTIONS,
  OPPORTUNITY_CATEGORIES,
  STAGE_GROUPS,
} from "@hl-bos/prc-core";
import { requireViewer } from "@/lib/session.ts";
import { descriptions, listOpportunities } from "@/lib/queries.ts";
import { resumeData } from "@/lib/resume-store.ts";
import {
  byCoverage,
  coverage,
  inFamily,
  searchPlan,
  type Coverage,
} from "@/lib/fit.ts";
import { createOpportunityAction } from "@/lib/actions.ts";
import { OppCard, label } from "@/components/Opp.tsx";

export default async function Discover({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const v = await requireViewer(),
    sp = await searchParams;
  const sections = DASHBOARD_SECTIONS[v.kind];
  const sec = sections.find((s) => s.key === sp["section"]);
  const showClosed = sp["view"] === "dismissed";
  const found = await listOpportunities(v, {
    ...(sec ? { category: sec.categories } : {}),
    ...(sp["q"] ? { q: sp["q"] } : {}),
    ...(showClosed ? { dismissed: true } : { statuses: [...STAGE_GROUPS.inbox] }),
  });
  const families = searchPlan(v.kind);
  const family = families.find((f) => f.key === sp["family"]);
  const inView = family
    ? found.filter((o) => inFamily(o.title, family.key, v.kind))
    : found;
  const facts = (await resumeData(v))?.facts.map((f) => f.fact) ?? [];
  const covered = new Map<string, Coverage>();
  if (facts.length) {
    const text = await descriptions(
      v,
      inView.map((o) => o.id),
    );
    for (const o of inView) covered.set(o.id, coverage(text.get(o.id) ?? null, facts));
  }
  const byFacts = sp["order"] === "facts" && facts.length > 0;
  const rows = byFacts ? byCoverage(inView, (o) => covered.get(o.id) ?? null) : inView;
  const fitLine = (id: string) => {
    if (!facts.length) return undefined;
    const c = covered.get(id);
    return c
      ? `Approved facts relate to ${c.related} of ${c.total} requirements${c.check ? `; ${c.check} to check yourself` : ""}`
      : "Fit to your facts unknown: no requirements stated";
  };
  return (
    <>
      <h1>Discover</h1>
      {sp["added"] ? <p className="notice ok">Added to your inbox.</p> : null}
      {sp["error"] ? <p className="notice err">{sp["error"]}</p> : null}
      <form className="filters" method="get">
        <input
          name="q"
          placeholder="Search employer or title"
          defaultValue={sp["q"] ?? ""}
          aria-label="Search"
        />
        <select name="section" defaultValue={sec?.key ?? ""} aria-label="Category">
          <option value="">All categories</option>
          {sections.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <select name="family" defaultValue={family?.key ?? ""} aria-label="Role family">
          <option value="">All role families</option>
          {families.map((f) => (
            <option key={f.key} value={f.key}>
              {f.label}
            </option>
          ))}
        </select>
        {facts.length ? (
          <select name="order" defaultValue={sp["order"] ?? ""} aria-label="Order">
            <option value="">Order: fit score</option>
            <option value="facts">Order: my approved facts</option>
          </select>
        ) : null}
        <select name="view" defaultValue={sp["view"] ?? ""} aria-label="View">
          <option value="">Inbox</option>
          <option value="dismissed">Dismissed</option>
        </select>
        <button className="btn">Filter</button>
      </form>
      <p className="muted">
        {rows.length} {showClosed ? "dismissed" : "in your inbox"}. Newly imported
        records stay unverified until you check them.
      </p>
      {rows.map((o) => (
        <OppCard key={o.id} o={o} {...(fitLine(o.id) ? { fit: fitLine(o.id)! } : {})} />
      ))}
      {!rows.length ? (
        <p className="card">
          Nothing here. No opportunity has been discovered for this view.{" "}
          <Link href="/import">Import records</Link> or add one below. Nothing is ever
          shown unless it is real data you or an authorized discovery source supplied.
        </p>
      ) : null}
      <details className="card">
        <summary>What to search for</summary>
        <p className="muted">
          Nothing here searches the web for you. These are the terms an authorized
          discovery source reads, or that you can paste into a job board.
        </p>
        <ul className="list">
          {families.map((f) => (
            <li key={f.key}>
              <b>{f.label}:</b> {f.terms.join(", ")}
            </li>
          ))}
        </ul>
      </details>
      <details className="card">
        <summary>Add an opportunity by hand</summary>
        <form action={createOpportunityAction} className="form">
          <label>
            Employer or platform
            <input name="employer" required maxLength={200} />
          </label>
          <label>
            Title
            <input name="title" required maxLength={300} />
          </label>
          <label>
            Category
            <select name="category">
              {OPPORTUNITY_CATEGORIES.filter(
                (c) =>
                  sections.some((s) =>
                    (s.categories as readonly string[]).includes(c),
                  ) || v.kind === "generic",
              ).map((c) => (
                <option key={c} value={c}>
                  {label(c)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Application link
            <input name="application_url" type="url" placeholder="https://…" />
          </label>
          <label>
            Source link
            <input name="source_url" type="url" placeholder="https://…" />
          </label>
          <label>
            Location
            <input name="location" />
          </label>
          <label>
            Work mode
            <select name="work_mode">
              <option value="unknown">Unknown</option>
              <option>remote</option>
              <option>hybrid</option>
              <option>onsite</option>
            </select>
          </label>
          <label>
            Pay from
            <input
              name="comp_min"
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
            />
          </label>
          <label>
            Pay to
            <input
              name="comp_max"
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
            />
          </label>
          <label>
            Pay unit
            <select name="comp_unit">
              <option value="unknown">Unknown</option>
              <option value="hourly">Hourly</option>
              <option value="annual">Annual</option>
              <option value="per_consultation">Per consultation</option>
              <option value="per_project">Per project</option>
              <option value="commission">Commission</option>
            </select>
          </label>
          <label>
            Deadline
            <input name="deadline" type="date" />
          </label>
          <button className="btn">Add to inbox</button>
        </form>
      </details>
    </>
  );
}
