import {
  FACT_AREAS,
  PIPELINES,
  SERVICES,
  SOURCE_TYPES,
  STAGES,
  STAGE_LABEL,
  dailyActions,
  dashboard,
  dollars,
  funnel,
  type Pipeline,
  type Stage,
} from "@hl-bos/agency-os";

import {
  followDoneAction,
  importCsvAction,
  importDiscoveryAction,
  importManualAction,
  importFmcsaAction,
  settingsAction,
} from "@/actions/agency";

import { Banner, Empty, Field, Page, btn, primary } from "@/components/agency-ui";
import { C, input, label } from "@/components/presence-style";
import { Card } from "@/components/ui";
import { FileAgencyRepository } from "@/lib/agency-store";

export const dynamic = "force-dynamic";

export default async function AgencyToday({
  searchParams,
}: {
  searchParams: Promise<{
    msg?: string;
    err?: string;
    pipeline?: string;
    service?: string;
    stage?: string;
  }>;
}) {
  const q = await searchParams;
  const s = await new FileAgencyRepository().load();
  const today = new Date().toISOString().slice(0, 10);
  const fu = funnel(s);
  const actions = dailyActions(s, today);
  const name = (id: string) =>
    s.companies.find((c) => c.id === id)?.legalName ?? "Unknown company";
  const st = s.settings ?? {};
  const dash = dashboard(
    s,
    {
      ...((PIPELINES as string[]).includes(q.pipeline ?? "")
        ? { pipeline: q.pipeline as Pipeline }
        : {}),
      ...(SERVICES.some((x) => x.id === q.service) ? { service: q.service! } : {}),
      ...((STAGES as readonly string[]).includes(q.stage ?? "")
        ? { stage: q.stage as Stage }
        : {}),
    },
    new Date(),
  );
  const f = dash.forecast;

  return (
    <Page
      title="HSCS consulting: today"
      intro="Find operations buyers, approve each message yourself, send it from your own mailbox, and track the answer. This screen keeps its own local working file. It is not the production database, it contacts no one, and it sends nothing."
    >
      <Banner {...(q.msg ? { msg: q.msg } : {})} {...(q.err ? { err: q.err } : {})} />

      <Card
        title="Revenue action center"
        sub={`${dash.scope} Every figure is counted from what is recorded here. Nothing is estimated.`}
      >
        <form
          method="get"
          style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}
        >
          <select name="pipeline" defaultValue={q.pipeline ?? ""} style={input}>
            <option value="">All divisions</option>
            {PIPELINES.map((p) => (
              <option key={p} value={p}>
                {p.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <select name="service" defaultValue={q.service ?? ""} style={input}>
            <option value="">All products and services</option>
            {SERVICES.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
          <select name="stage" defaultValue={q.stage ?? ""} style={input}>
            <option value="">All stages</option>
            {STAGES.map((x) => (
              <option key={x} value={x}>
                {STAGE_LABEL[x]}
              </option>
            ))}
          </select>
          <button style={btn}>Filter</button>
        </form>
        <div style={{ display: "flex", gap: 22, flexWrap: "wrap", fontSize: 13 }}>
          {(
            [
              ["New prospects", dash.newProspects],
              ["Qualified", dash.qualified],
              ["Need research", dash.needsResearch],
              ["Awaiting your approval", dash.awaitingApproval],
              ["Follow-ups due", dash.followUpsDue],
              ["Responded", dash.responses],
              ["Meetings scheduled", dash.meetings],
              ["Proposals outstanding", dash.proposalsOutstanding],
            ] as [string, number][]
          ).map(([k, v]) => (
            <div key={k}>
              <div style={{ fontSize: 20 }}>{v}</div>
              <div style={{ color: C.muted }}>{k}</div>
            </div>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            gap: 22,
            flexWrap: "wrap",
            fontSize: 13,
            marginTop: 16,
          }}
        >
          {(
            [
              ["Potential", dollars(f.potentialCents)],
              ["Probability-weighted", dollars(f.weightedCents)],
              ["Contracted", dollars(f.contractedCents)],
              ["Earned", dollars(f.earnedCents)],
              ["Collected", dollars(f.receivedCents)],
              ["Monthly recurring", dollars(f.mrrCents)],
              ["Placement fees (collected)", dollars(dash.placementFees.received)],
              ["Commissions (collected)", dollars(dash.commissions.received)],
            ] as [string, string][]
          ).map(([k, v]) => (
            <div key={k}>
              <div style={{ fontSize: 20 }}>{v}</div>
              <div style={{ color: C.muted }}>{k}</div>
            </div>
          ))}
        </div>
        <p style={{ margin: "12px 0 0", color: C.muted, fontSize: 12.5 }}>
          {f.unestimated > 0
            ? `${f.unestimated} open opportunit${f.unestimated === 1 ? "y has" : "ies have"} no value set and ${f.unestimated === 1 ? "is" : "are"} left out of potential. `
            : ""}
          Zero means nothing is recorded, not that nothing will come. Stage
          probabilities are placeholders until you set them.
        </p>
      </Card>

      <Card title="Pipeline" sub="Counts of what is actually in the working file.">
        {fu.companies === 0 ? (
          <Empty>
            Nothing yet. Add prospects below: a CSV from your discovery work, or
            carriers from the public FMCSA census.
          </Empty>
        ) : (
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap", fontSize: 13 }}>
            {(
              [
                ["Companies", fu.companies],
                ["Scored", fu.scored],
                ["Claimed", fu.claimed],
                ["Waiting for your approval", fu.drafts],
                ["Approved, not yet sent", fu.approved],
                ["Sent", fu.sent],
                ["Replies logged", fu.replies],
                ["Do not contact", fu.suppressed],
              ] as [string, number][]
            ).map(([k, v]) => (
              <div key={k}>
                <div style={{ fontSize: 20 }}>{v}</div>
                <div style={{ color: C.muted }}>{k}</div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card
        title="Do these today"
        sub="Follow-ups due, messages to approve or send, then the best-fitting prospects you have not contacted."
      >
        {actions.length === 0 ? (
          <Empty>Nothing to do today.</Empty>
        ) : (
          <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
            <tbody>
              {actions.map((a, i) => (
                <tr key={i} style={{ borderTop: `1px solid ${C.border}` }}>
                  <td style={{ padding: "7px 0", width: 190, color: C.muted }}>
                    {
                      {
                        follow_up: "Follow up",
                        approve_draft: "Approve message",
                        send_approved: "Send approved message",
                        top_prospect: "Consider",
                        research: "Research",
                      }[a.kind]
                    }
                  </td>
                  <td>
                    {name(a.companyId)}{" "}
                    <span style={{ color: C.muted }}>
                      · {a.detail}
                      {a.due ? ` · due ${a.due}` : ""}
                    </span>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {a.kind === "follow_up" ? (
                      <form action={followDoneAction}>
                        <input
                          type="hidden"
                          name="id"
                          value={
                            s.followUps.find(
                              (f) =>
                                f.companyId === a.companyId &&
                                !f.doneAt &&
                                f.due === a.due,
                            )?.id ?? ""
                          }
                        />
                        <button style={btn}>Done</button>
                      </form>
                    ) : (
                      <a
                        href={
                          a.kind === "top_prospect" || a.kind === "research"
                            ? "/agency/prospects"
                            : "/agency/drafts"
                        }
                        style={{ color: C.link, fontSize: 12.5 }}
                      >
                        Open
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card
        title="Add prospects from a file"
        sub="Any CSV with a header row and a company-name column. Check first: it reports what would happen and saves nothing."
      >
        <form action={importCsvAction}>
          <Field
            name="source"
            text="Where this list came from (a short label)"
            defaultValue="chatgpt_discovery"
          />
          <label style={label} htmlFor="csv">
            Paste the CSV
          </label>
          <textarea
            id="csv"
            name="csv"
            rows={6}
            style={{ ...input, fontFamily: "monospace" }}
            placeholder="Company,Website,City,State,Email,Contact,Title,Industry,Trucks,Notes"
          />
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button name="mode" value="check" style={btn}>
              Check only
            </button>
            <button name="mode" value="add" style={primary}>
              Add to pipeline
            </button>
          </div>
        </form>
        <p style={{ margin: "10px 0 0", color: C.muted, fontSize: 12 }}>
          Everything added is marked <em>inferred</em> until you verify it with a source
          link. Unsubscribed people are skipped.
        </p>
      </Card>

      <Card
        title="Add one discovery by hand"
        sub="The same checks as a file: source, date, evidence link and verification are required, duplicates are matched, suppressed contacts are skipped. Facts you enter are stored as inferred until you verify them."
      >
        <form action={importManualAction}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: 10,
            }}
          >
            <Field
              name="source"
              text="Source (required)"
              placeholder="e.g. Transportation Operations Brief"
            />
            <Field
              name="discoveredAt"
              text="Date found (YYYY-MM-DD)"
              placeholder="2026-12-17"
            />
            <Field name="company" text="Company (required)" />
            <Field name="website" text="Website" />
            <Field name="city" text="City" />
            <Field name="state" text="State" />
            <Field name="dot" text="DOT number" />
            <Field name="contactName" text="Contact name" />
            <Field name="contactTitle" text="Contact title" />
            <Field name="contactEmail" text="Contact email" />
            <Field name="need" text="Business need the source claims" />
            <Field name="evidence" text="Evidence statement" />
            <Field name="evidenceUrl" text="Evidence link (https://)" />
            <Field name="sourceUrl" text="Source page link (https://)" />
            <Field name="verifiedAt" text="Date source last checked" />
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "6px 0" }}>
            <select
              name="pipeline"
              style={input}
              defaultValue="hscs_consulting"
              aria-label="Division"
            >
              {PIPELINES.map((p) => (
                <option key={p} value={p}>
                  {p.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            <select
              name="verification"
              style={input}
              defaultValue="inferred"
              aria-label="What the source says about itself"
            >
              <option value="inferred">source says: inferred</option>
              <option value="verified">source says: verified (needs a link)</option>
            </select>
            <select
              name="sourceType"
              style={input}
              defaultValue="manual"
              aria-label="Source type"
            >
              {SOURCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            <select
              name="area"
              style={input}
              defaultValue="other"
              aria-label="Evidence area"
            >
              {FACT_AREAS.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            <select
              name="product"
              style={input}
              defaultValue=""
              aria-label="Suggested product"
            >
              <option value="">no product suggested</option>
              {SERVICES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button name="mode" value="check" style={btn}>
              Check only
            </button>
            <button name="mode" value="add" style={primary}>
              Add to pipeline
            </button>
          </div>
        </form>
      </Card>

      <Card
        title="Add discoveries (JSON or CSV, schema hlg-discovery-v1)"
        sub="From HLG Discovery and AI Reviews, the Transportation Operations Brief, prospect research or a ChatGPT discovery worker. Each record keeps its source, date, claimed verification, evidence and pipeline. Documented in docs/agency-os/discovery-import-schema.md."
      >
        <p style={{ margin: "0 0 10px", fontSize: 13 }}>
          Templates with fictional example records:{" "}
          <a href="/api/agency/template/csv" style={{ color: C.link }}>
            CSV
          </a>{" "}
          ·{" "}
          <a href="/api/agency/template/json" style={{ color: C.link }}>
            JSON
          </a>
        </p>
        <form action={importDiscoveryAction}>
          <label style={label} htmlFor="file">
            Choose a file (or paste below)
          </label>
          <input
            id="file"
            name="file"
            type="file"
            accept=".csv,.json,text/csv,application/json"
            style={{ ...input, marginBottom: 10 }}
          />
          <label style={label} htmlFor="format">
            Format
          </label>
          <select
            id="format"
            name="format"
            style={{ ...input, width: 140, marginBottom: 10 }}
          >
            <option value="json">JSON</option>
            <option value="csv">CSV</option>
          </select>
          <label style={label} htmlFor="text">
            Paste the file
          </label>
          <textarea
            id="text"
            name="text"
            rows={6}
            style={{ ...input, fontFamily: "monospace" }}
          />
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button name="mode" value="check" style={btn}>
              Check only
            </button>
            <button name="mode" value="add" style={primary}>
              Add to pipeline
            </button>
          </div>
        </form>
        <p style={{ margin: "10px 0 0", color: C.muted, fontSize: 12 }}>
          Nothing is invented: a record missing its source, date, pipeline or evidence
          is refused with the reason. A source that says &ldquo;verified&rdquo; is shown
          as a claim until you confirm it.
        </p>
      </Card>

      <Card
        title="Add carriers from the public FMCSA census"
        sub="Active freight carriers with a public email, by state and fleet size. Public record; passenger carriers are left out."
      >
        <form
          action={importFmcsaAction}
          style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}
        >
          <Field name="state" text="State" defaultValue="NY" maxLength={2} />
          <Field name="min" text="Fewest trucks" type="number" defaultValue={20} />
          <Field name="max" text="Most trucks" type="number" defaultValue={500} />
          <Field
            name="rows"
            text="How many (up to 1000)"
            type="number"
            defaultValue={100}
          />
          <div style={{ display: "flex", gap: 8, gridColumn: "1 / -1" }}>
            <button name="mode" value="check" style={btn}>
              Check only
            </button>
            <button name="mode" value="add" style={primary}>
              Add to pipeline
            </button>
          </div>
        </form>
      </Card>

      <Card
        title="Sender details"
        sub="Needed before any message can be prepared for sending. A commercial email must carry a real postal address."
      >
        <form action={settingsAction} style={{ display: "grid", gap: 4 }}>
          <Field
            name="senderName"
            text="Your name as it signs the message"
            defaultValue={st.senderName ?? "Keith Herman"}
          />
          <Field
            name="senderTitle"
            text="Your title line"
            defaultValue={st.senderTitle ?? "founder of Herman Supply Chain Solutions"}
          />
          <Field
            name="postalAddress"
            text="Postal address (required)"
            defaultValue={st.postalAddress ?? ""}
          />
          <div>
            <button style={primary}>Save</button>
          </div>
        </form>
        {!st.postalAddress ? (
          <p style={{ margin: "10px 0 0", color: C.yellow, fontSize: 12.5 }}>
            No postal address on file, so nothing can be prepared for sending yet.
          </p>
        ) : null}
      </Card>
    </Page>
  );
}
