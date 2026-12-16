import Link from "next/link";
import { DASHBOARD_SECTIONS, money } from "@hl-bos/prc-core";
import { requireViewer } from "@/lib/session.ts";
import { dashboard } from "@/lib/queries.ts";
import { OppCard, label } from "@/components/Opp.tsx";

export default async function Dashboard() {
  const v = await requireViewer();
  const d = await dashboard(v);
  const sections = DASHBOARD_SECTIONS[v.kind];
  const inbox = d.opps.filter((o) => ["discovered", "under_review"].includes(o.status));
  const tile = (n: number | string, l: string, href: string) => (
    <Link href={href} className="tile">
      <b>{n}</b>
      <span>{l}</span>
    </Link>
  );
  const next = d.opps
    .filter(
      (o) =>
        o.next_action &&
        ![
          "not_selected",
          "archived",
          "expired",
          "declined",
          "withdrawn",
          "completed",
        ].includes(o.status),
    )
    .slice(0, 5);
  return (
    <>
      <h1>{v.name.split(" ")[0]}’s Revenue Center</h1>
      {!v.emailConfirmed ? (
        <p className="notice">
          Your email address is not confirmed, so no email will be sent to you.
        </p>
      ) : null}
      <section aria-label="Opportunities">
        <h2>Opportunities</h2>
        <div className="tiles">
          {tile(d.m.newToday, "New today", "/discover")}
          {tile(d.m.newWeek, "New this week", "/discover")}
          {tile(d.m.qualified, "Qualified (70+)", "/discover")}
          {tile(d.m.highPriority.length, "High priority", "/discover")}
          {tile(d.m.needsVerification, "Need verification", "/discover")}
          {tile(d.m.awaiting, "Awaiting response", "/pipeline")}
          {tile(d.m.interviews.length, "Interviews / assessments", "/pipeline")}
          {tile(d.m.offers, "Offers", "/pipeline")}
          {tile(d.engagements.length, "Open consulting", "/consulting")}
          {tile(d.m.active, "Active contracts", "/pipeline")}
        </div>
      </section>
      <section aria-label="Revenue">
        <h2>Revenue</h2>
        <p className="muted">
          Potential revenue is a hope, not income. It is never added to the other lines.
        </p>
        <div className="tiles">
          <div className="tile potential">
            <b>{money(d.revenue.potentialCents)}</b>
            <span>Potential (not earned)</span>
          </div>
          <div className="tile">
            <b>{money(d.revenue.contractedCents)}</b>
            <span>Contracted</span>
          </div>
          <div className="tile">
            <b>{money(d.revenue.earnedCents)}</b>
            <span>Earned</span>
          </div>
          <div className="tile">
            <b>{money(d.revenue.outstandingCents)}</b>
            <span>Outstanding</span>
          </div>
          <div className="tile">
            <b>{money(d.revenue.receivedCents)}</b>
            <span>Received</span>
          </div>
          <div className="tile">
            <b>{money(d.monthReceivedCents)}</b>
            <span>Received this month</span>
          </div>
          <div className="tile">
            <b>{money(d.ytdReceivedCents)}</b>
            <span>Received this year</span>
          </div>
          <div className="tile">
            <b>{d.revenue.billableHours}</b>
            <span>Billable hours</span>
          </div>
        </div>
      </section>
      <section>
        <h2>Needs attention</h2>
        {d.m.deadlines.length ? (
          <>
            <h3>Application deadlines</h3>
            {d.m.deadlines.map((o) => (
              <OppCard key={o.id} o={o} />
            ))}
          </>
        ) : (
          <p className="muted">No application deadlines in the next 14 days.</p>
        )}
        {d.m.interviews.length ? (
          <>
            <h3>Interview &amp; assessment invitations</h3>
            {d.m.interviews.map((o) => (
              <OppCard key={o.id} o={o} />
            ))}
          </>
        ) : (
          <p className="muted">No interview or assessment invitations.</p>
        )}
        <h3>Recruiter responses (last 14 days)</h3>
        {d.comms.length ? (
          <ul className="list">
            {d.comms.map((c) => (
              <li key={c.id}>
                <b>{c.employer ?? "Consulting"}</b>: {c.summary}{" "}
                <span className="muted">
                  ({c.occurred_at.toISOString().slice(0, 10)})
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">
            None recorded. Log replies on an opportunity or consulting record.
          </p>
        )}
        <h3>Expert consulting requests</h3>
        {d.engagements.length ? (
          <ul className="list">
            {d.engagements.map((e) => (
              <li key={e.id}>
                <Link href={`/consulting/${e.id}`}>
                  {e.network}: {e.topic}
                </Link>{" "}
                <span className="tag">{label(e.stage)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No open consulting requests.</p>
        )}
        <h3>Recommended next actions</h3>
        {next.length ? (
          <ul className="list">
            {next.map((o) => (
              <li key={o.id}>
                <Link href={`/opportunities/${o.id}`}>
                  {o.employer} — {o.title}
                </Link>
                : {o.next_action}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No next actions set. Open an opportunity to set one.</p>
        )}
      </section>
      {d.m.highPriority.length ? (
        <section>
          <h2>High-priority opportunities</h2>
          {d.m.highPriority.slice(0, 5).map((o) => (
            <OppCard key={o.id} o={o} />
          ))}
        </section>
      ) : null}
      <section>
        <h2>New in your inbox ({inbox.length})</h2>
        {inbox.length ? (
          inbox.slice(0, 5).map((o) => <OppCard key={o.id} o={o} />)
        ) : (
          <p className="muted">
            Nothing new. Nothing has been discovered yet, or everything has been
            reviewed. Import records or add one on Discover.
          </p>
        )}
      </section>
      <section>
        <h2>By category</h2>
        <div className="tiles">
          {sections.map((s) => {
            const n = d.opps.filter(
              (o) =>
                (s.categories as readonly string[]).includes(o.category) &&
                !["archived", "not_selected", "expired"].includes(o.status),
            ).length;
            return (
              <Link key={s.key} className="tile" href={`/discover?section=${s.key}`}>
                <b>{n}</b>
                <span>{s.label}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
