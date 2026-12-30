import { recruitmentReadiness } from "@hl-bos/agency-os";

import { importRecruitsAction, recordHiringCheckAction } from "@/actions/agency";
import { Banner, Empty, Field, Page, btn, primary } from "@/components/agency-ui";
import { C, input, label } from "@/components/presence-style";
import { Card } from "@/components/ui";
import { FileAgencyRepository } from "@/lib/agency-store";

export const dynamic = "force-dynamic";

const STATUS = {
  identified: "Identified only",
  hiring_verified: "Hiring checked",
  employer_confirmed: "Employer confirmed",
} as const;
const MARK = { done: "Done", open: "Open", blocked: "Blocked" } as const;

export default async function RecruitmentPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; err?: string }>;
}) {
  const q = await searchParams;
  const s = await new FileAgencyRepository().load();
  const r = recruitmentReadiness(s);
  const company = new Map(s.companies.map((c) => [c.id, c]));
  const rows = Object.values(s.recruiting ?? {}).sort(
    (a, b) => (b.cdlDrivers ?? -1) - (a.cdlDrivers ?? -1),
  );

  return (
    <Page
      title="Driver recruitment: readiness"
      intro="Employer research only. Recruitment is on legal hold, so nothing here contacts anyone, advertises, invoices or takes a fee. No candidate information is kept here."
    >
      <Banner {...(q.msg ? { msg: q.msg } : {})} {...(q.err ? { err: q.err } : {})} />
      <Card
        title="Not ready to launch"
        sub={`${r.queued} identified, ${r.hiringVerified} with hiring checked, ${r.employerConfirmed} confirmed by the employer.`}
      >
        {r.gates.map((g) => (
          <p key={g.label} style={{ margin: "0 0 10px", fontSize: 13 }}>
            <strong
              style={{
                color:
                  g.state === "done"
                    ? C.green
                    : g.state === "blocked"
                      ? C.red
                      : C.yellow,
              }}
            >
              {MARK[g.state]}
            </strong>{" "}
            {g.label}
            <span style={{ display: "block", color: C.muted, fontSize: 12 }}>
              {g.detail}
            </span>
          </p>
        ))}
      </Card>
      <Card title="Next actions" sub="In order. None of these is done automatically.">
        <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.7 }}>
          {r.nextActions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ol>
      </Card>
      {rows.length ? (
        <Card
          title="Record a hiring check"
          sub="After you have seen an opening on the carrier's own page. This records what you saw; it contacts no one."
        >
          <form action={recordHiringCheckAction}>
            <Field name="dot" text="DOT number" inputMode="numeric" required />
            <Field name="url" text="Link to the hiring page" type="url" required />
            <button style={primary}>Record</button>
          </form>
        </Card>
      ) : null}
      <Card
        title="Research queue"
        sub="Largest CDL driver count first, as filed with FMCSA. A filing does not show that a carrier is hiring."
      >
        {rows.length ? (
          <>
            <p style={{ margin: "0 0 10px", fontSize: 13 }}>
              <a href="/api/agency/recruitment-export" style={{ color: C.link }}>
                Download as CSV
              </a>
            </p>
            {rows.map((x) => {
              const c = company.get(x.companyId);
              return (
                <div
                  key={x.companyId}
                  style={{
                    borderTop: `1px solid ${C.border}`,
                    padding: "8px 0",
                    fontSize: 13,
                    overflowWrap: "anywhere",
                  }}
                >
                  {c?.legalName ?? "Unknown company"}
                  <span style={{ display: "block", color: C.muted, fontSize: 12 }}>
                    {[c?.city, c?.region].filter(Boolean).join(", ")} · DOT{" "}
                    {x.dotNumber} · {x.powerUnits ?? "unknown"} trucks ·{" "}
                    {x.cdlDrivers ?? "unknown"} CDL drivers · {STATUS[x.status]} ·{" "}
                    <a href={x.sourceUrl} style={{ color: C.link }}>
                      source {x.sourceDate}
                    </a>
                  </span>
                </div>
              );
            })}
          </>
        ) : (
          <Empty>
            No carriers loaded. Nothing is shown until a queue file is added.
          </Empty>
        )}
      </Card>
      <Card
        title="Load a research queue file"
        sub="CSV with company, dot_number, source_url and source_date. Every carrier is loaded as identified only."
      >
        <form action={importRecruitsAction}>
          <label style={label} htmlFor="file">
            Choose a file
          </label>
          <input id="file" name="file" type="file" accept=".csv" style={input} />
          <label style={{ ...label, marginTop: 10 }} htmlFor="csv">
            Or paste it
          </label>
          <textarea
            id="csv"
            name="csv"
            rows={4}
            style={{ ...input, fontFamily: "monospace" }}
          />
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button name="mode" value="check" style={btn}>
              Check only
            </button>
            <button name="mode" value="add" style={primary}>
              Add to queue
            </button>
          </div>
        </form>
      </Card>
    </Page>
  );
}
