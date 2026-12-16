import Link from "next/link";
import {
  DASHBOARD_SECTIONS,
  OPPORTUNITY_CATEGORIES,
  STAGE_GROUPS,
} from "@hl-bos/prc-core";
import { requireViewer } from "@/lib/session.ts";
import { listOpportunities } from "@/lib/queries.ts";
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
  const rows = await listOpportunities(v, {
    ...(sec ? { category: sec.categories } : {}),
    ...(sp["q"] ? { q: sp["q"] } : {}),
    ...(showClosed ? { dismissed: true } : { statuses: [...STAGE_GROUPS.inbox] }),
  });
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
        <OppCard key={o.id} o={o} />
      ))}
      {!rows.length ? (
        <p className="card">
          Nothing here. No opportunity has been discovered for this view.{" "}
          <Link href="/import">Import records</Link> or add one below. Nothing is ever
          shown unless it is real data you or an authorized discovery source supplied.
        </p>
      ) : null}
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
