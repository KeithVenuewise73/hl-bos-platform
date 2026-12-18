import {
  COMPLIANCE_MATRIX,
  DEFAULT_SCORING,
  SERVICES,
  budgetOf,
  budgetStatus,
  costByAgent,
  resolveConfig,
  usageToday,
} from "@hl-bos/agency-os";

import { revenueSettingsAction } from "@/actions/agency";
import { Banner, Field, Page, primary } from "@/components/agency-ui";
import { C } from "@/components/presence-style";
import { Card } from "@/components/ui";
import { FileAgencyRepository } from "@/lib/agency-store";
import { readEnvFile } from "@/lib/secrets";

export const dynamic = "force-dynamic";

export default async function Settings({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; err?: string }>;
}) {
  const q = await searchParams;
  const s = await new FileAgencyRepository().load();
  const env = await readEnvFile();
  const cfg = resolveConfig({ ...DEFAULT_SCORING, ...(s.settings?.scoring ?? {}) });
  const ai = budgetOf(s);
  const used = usageToday(s, new Date());
  const month = budgetStatus(s, new Date());
  const byAgent = costByAgent(s, new Date());
  const cleared = s.settings?.outreachServices ?? [];
  const w = cfg.weights;
  const r = (n: number) => Math.round(n * 10) / 10;

  return (
    <Page
      title="Settings"
      intro="Scoring weights, AI limits and which services may be named in outreach. Nothing here needs a code change. Saving re-scores every company."
    >
      <Banner {...(q.msg ? { msg: q.msg } : {})} {...(q.err ? { err: q.err } : {})} />
      <Card
        title="Compliance readiness: what blocks live outreach"
        sub="From docs/architecture/86-compliance-readiness-matrix.md. A work list for qualified counsel, not legal approval. No attorney has been designated."
      >
        <table style={{ width: "100%", fontSize: 12.5, borderCollapse: "collapse" }}>
          <tbody>
            {COMPLIANCE_MATRIX.map((i) => (
              <tr key={i.n} style={{ borderTop: `1px solid ${C.border}` }}>
                <td style={{ padding: "6px 8px 6px 0", verticalAlign: "top" }}>
                  {i.n}
                </td>
                <td style={{ padding: 6, verticalAlign: "top" }}>
                  {i.item}
                  <div style={{ color: C.muted }}>{i.status}</div>
                </td>
                <td style={{ padding: 6, verticalAlign: "top", whiteSpace: "nowrap" }}>
                  risk {i.risk}
                  <div style={{ color: C.muted }}>
                    {i.counselRequired ? "counsel needed" : "no counsel"}
                  </div>
                </td>
                <td style={{ padding: 6, verticalAlign: "top", color: C.red }}>
                  blocks {i.blocks.join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <form action={revenueSettingsAction}>
        <Card
          title="Qualification weights"
          sub="Provisional model: pain and business needs 25, purchase intent and triggers 20, service alignment 15, company and fleet profile 15, revenue potential 10, decision-maker access 10, geography 5. Any numbers work; they are scaled to total 100."
        >
          <div
            style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}
          >
            <Field
              name="w_need"
              text="Purchase intent and trigger events"
              type="number"
              step="any"
              defaultValue={r(w.need)}
            />
            <Field
              name="w_pain"
              text="Operational pain and business needs"
              type="number"
              step="any"
              defaultValue={r(w.pain)}
            />
            <Field
              name="w_alignment"
              text="Service alignment"
              type="number"
              step="any"
              defaultValue={r(w.alignment)}
            />
            <Field
              name="w_profile"
              text="Company and fleet profile"
              type="number"
              step="any"
              defaultValue={r(w.profile)}
            />
            <Field
              name="w_revenue"
              text="Revenue potential"
              type="number"
              step="any"
              defaultValue={r(w.revenue)}
            />
            <Field
              name="w_access"
              text="Decision-maker access"
              type="number"
              step="any"
              defaultValue={r(w.access)}
            />
            <Field
              name="w_geo"
              text="Geographic alignment"
              type="number"
              step="any"
              defaultValue={r(w.geo)}
            />
            <Field
              name="targetValue"
              text="Opportunity value that earns full revenue score ($)"
              type="number"
              defaultValue={cfg.targetValueCents / 100}
            />
            <Field
              name="highPriority"
              text="High priority from (0-100)"
              type="number"
              defaultValue={cfg.highPriority}
            />
            <Field
              name="mediumPriority"
              text="Medium priority from"
              type="number"
              defaultValue={cfg.mediumPriority}
            />
            <Field
              name="minCompleteness"
              text="Evidence needed before any priority (0-100)"
              type="number"
              defaultValue={cfg.minCompleteness}
            />
          </div>
          <Field
            name="targetStates"
            text="Target states (two-letter codes, separated by commas)"
            defaultValue={cfg.targetStates.join(", ")}
          />
        </Card>

        <Card
          title="AI"
          sub="Used for service recommendations and drafting. Every AI answer is checked against the recorded facts and the same message rules; if it fails, the template answers instead."
        >
          <p style={{ margin: "0 0 10px", fontSize: 13 }}>
            AI key:{" "}
            {env["ANTHROPIC_API_KEY"] ? (
              <span style={{ color: C.green }}>
                saved on this computer (never shown)
              </span>
            ) : (
              <span style={{ color: C.yellow }}>
                not saved, so the template is used
              </span>
            )}
            {" · "}Today: {used.calls} call(s), about{" "}
            {(used.costCents / 100).toFixed(2)} dollars.
            <br />
            This month: ${(month.spentCents / 100).toFixed(2)} of $
            {(month.limitCents / 100).toFixed(2)} ({Math.round(month.percent)}%).{" "}
            {month.level === "warning"
              ? "Warning: close to the monthly limit."
              : month.level === "limit"
                ? "Limit reached: AI is stopped and templates answer instead. Raising the limit needs your approval."
                : ""}
            <br />
            By AI employee this month:{" "}
            {byAgent.length
              ? byAgent
                  .map((a) => `${a.agent} $${(a.costCents / 100).toFixed(2)}`)
                  .join(", ")
              : "no spend yet"}
            .
          </p>
          <label style={{ fontSize: 13, display: "block", marginBottom: 10 }}>
            <input type="checkbox" name="aiEnabled" defaultChecked={ai.enabled} />{" "}
            Switch AI on (it stays off until you do, and until both prices below are
            set)
          </label>
          <div
            style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}
          >
            <Field name="aiModel" text="Model" defaultValue={ai.model} />
            <Field
              name="aiCalls"
              text="Most calls per day"
              type="number"
              defaultValue={ai.dailyCalls}
            />
            <Field
              name="aiDollars"
              text="Most spend per day (dollars)"
              type="number"
              step="any"
              defaultValue={ai.dailyCostCents / 100}
            />
            <Field
              name="aiIn"
              text="Provider price: dollars per million input tokens"
              type="number"
              step="any"
              defaultValue={ai.inputCentsPerMTok / 100}
            />
            <Field
              name="aiOut"
              text="Provider price: dollars per million output tokens"
              type="number"
              step="any"
              defaultValue={ai.outputCentsPerMTok / 100}
            />
          </div>
          <p style={{ margin: "8px 0 0", color: C.muted, fontSize: 12 }}>
            Prices are left at zero on purpose: I do not know the current price of the
            model, and cost tracking needs the real figure. Take it from the
            provider&apos;s pricing page.
          </p>
        </Card>

        <Card
          title="Services that may be named in outreach"
          sub="Every service is provisional. A tick lets a message name it. It never shows a price. Leave all unticked until you have approved the service."
        >
          {SERVICES.map((sv) => (
            <label
              key={sv.id}
              style={{ display: "block", fontSize: 13, marginBottom: 4 }}
            >
              <input
                type="checkbox"
                name={`clear_${sv.id}`}
                defaultChecked={sv.status === "active" || cleared.includes(sv.id)}
              />{" "}
              {sv.name}{" "}
              <span style={{ color: C.muted }}>
                ({sv.pipeline.replace(/_/g, " ")}, {sv.status})
              </span>
            </label>
          ))}
        </Card>

        <Card
          title="Sending"
          sub="You send every message yourself. This limit stops a day getting out of hand."
        >
          <Field
            name="dailySendLimit"
            text="Most messages you can mark as sent per day"
            type="number"
            defaultValue={s.settings?.dailySendLimit ?? 10}
          />
          <p style={{ margin: 0, color: C.muted, fontSize: 12 }}>
            Follow-ups are scheduled 3, 7 and 14 days after each send, and stop when the
            person replies or unsubscribes. Gmail: <strong>not connected</strong>. It
            needs your Google sign-in approval, which has not been given, and even then
            the software can only create drafts and read replies, never send.
          </p>
          <p style={{ margin: "6px 0 0", color: C.muted, fontSize: 12 }}>
            API ingestion token:{" "}
            {env["AGENCY_INGEST_TOKEN"] && env["AGENCY_INGEST_TOKEN"].length >= 24
              ? "saved"
              : "not set, so the ingestion endpoint refuses all requests"}
            .
          </p>
        </Card>
        <button style={primary}>Save settings</button>
      </form>
    </Page>
  );
}
