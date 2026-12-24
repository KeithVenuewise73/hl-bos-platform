import {
  DEFAULT_STAGE_PROBABILITY,
  PIPELINES,
  SERVICES,
  STAGES,
  STAGE_LABEL,
  dollars,
  forecast,
} from "@hl-bos/agency-os";

import {
  addLineAction,
  clearLinesAction,
  moneyAction,
  proposalAction,
  proposalStepAction,
  stageAction,
  valueAction,
} from "@/actions/agency";
import { Banner, Empty, Page, btn, primary } from "@/components/agency-ui";
import { C, input } from "@/components/presence-style";
import { Card } from "@/components/ui";
import { FileAgencyRepository } from "@/lib/agency-store";

export const dynamic = "force-dynamic";

export default async function PipelinePage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; err?: string }>;
}) {
  const q = await searchParams;
  const s = await new FileAgencyRepository().load();
  const f = forecast(s);
  const opps = s.opportunities ?? [];
  const name = (id: string) =>
    s.companies.find((c) => c.id === id)?.legalName ?? "Unknown";
  const tiles: [string, string, string][] = [
    [
      "Quoted",
      dollars(f.quotedCents),
      "approved or sent proposals; separate from the estimate, never added to it",
    ],
    [
      "Potential",
      dollars(f.potentialCents),
      `${f.openOpportunities} open, ${f.unestimated} without an estimate (not counted)`,
    ],
    [
      "Probability-weighted",
      dollars(f.weightedCents),
      "uses stage probabilities that are first-draft guesses",
    ],
    ["Contracted", dollars(f.contractedCents), "signed"],
    ["Earned", dollars(f.earnedCents), "work or placement milestone delivered"],
    ["Received", dollars(f.receivedCents), "cash in"],
    ["Monthly recurring", dollars(f.mrrCents), "won subscriptions and retainers"],
  ];

  return (
    <Page
      title="Pipeline and revenue"
      intro="Potential, weighted, contracted, earned and received revenue are kept apart. A deal with no value estimate is counted but never valued at zero. Revenue is recorded by hand against an invoice, payment or placement reference, and a reference can be recorded once."
    >
      <Banner {...(q.msg ? { msg: q.msg } : {})} {...(q.err ? { err: q.err } : {})} />
      <Card
        title="Revenue"
        sub="Everything here is from entries in the working file. Payments are not connected."
      >
        <div
          style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}
        >
          {tiles.map(([k, v, n]) => (
            <div key={k}>
              <div style={{ fontSize: 20 }}>{v}</div>
              <div style={{ fontSize: 13 }}>{k}</div>
              <div style={{ color: C.muted, fontSize: 11.5 }}>{n}</div>
            </div>
          ))}
        </div>
        <p style={{ margin: "12px 0 0", color: C.muted, fontSize: 12 }}>
          Stage probabilities (placeholders, not measured):{" "}
          {STAGES.map(
            (x) =>
              `${STAGE_LABEL[x]} ${Math.round(DEFAULT_STAGE_PROBABILITY[x] * 100)}%`,
          ).join(", ")}
          .
        </p>
      </Card>

      <Card title="By stage">
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", fontSize: 13 }}>
          {STAGES.map((x) => (
            <div key={x}>
              <div style={{ fontSize: 18 }}>{f.byStage[x]}</div>
              <div style={{ color: C.muted }}>{STAGE_LABEL[x]}</div>
            </div>
          ))}
        </div>
        {Object.keys(f.byPipeline).length ? (
          <p style={{ margin: "12px 0 0", color: C.muted, fontSize: 12.5 }}>
            {Object.entries(f.byPipeline)
              .map(
                ([k, v]) =>
                  `${k.replace(/_/g, " ")}: ${v.open} open, ${dollars(v.potentialCents)} potential, ${dollars(v.weightedCents)} weighted`,
              )
              .join(" · ")}
          </p>
        ) : null}
      </Card>

      {opps.length === 0 ? (
        <Card title="Opportunities">
          <Empty>
            No opportunities yet. Importing discoveries opens one per company in the
            pipeline you name, or open one from the Prospects page.
          </Empty>
        </Card>
      ) : (
        opps.map((o) => {
          const props = (s.proposals ?? []).filter((p) => p.opportunityId === o.id);
          const money = (s.revenue ?? []).filter((r) => r.opportunityId === o.id);
          return (
            <Card
              key={o.id}
              title={`${name(o.companyId)} · ${o.pipeline.replace(/_/g, " ")}${o.service ? ` · ${o.service}` : ""}`}
              sub={`Stage: ${STAGE_LABEL[o.stage]}${o.closedReason ? ` (${o.closedReason})` : ""}`}
            >
              <div
                style={{
                  display: "flex",
                  gap: 14,
                  flexWrap: "wrap",
                  alignItems: "flex-end",
                }}
              >
                <form
                  action={stageAction}
                  style={{ display: "flex", gap: 6, flexWrap: "wrap" }}
                >
                  <input type="hidden" name="opp" value={o.id} />
                  <select
                    name="to"
                    defaultValue={o.stage}
                    style={{ ...input, width: 190 }}
                  >
                    {STAGES.map((x) => (
                      <option key={x} value={x}>
                        {STAGE_LABEL[x]}
                      </option>
                    ))}
                  </select>
                  <input
                    name="reason"
                    placeholder="Reason (needed to close as lost)"
                    style={{ ...input, width: 220 }}
                  />
                  <button style={btn}>Move</button>
                </form>
                <form
                  action={valueAction}
                  style={{ display: "flex", gap: 6, flexWrap: "wrap" }}
                >
                  <input type="hidden" name="opp" value={o.id} />
                  <input
                    name="dollars"
                    placeholder="First-year value ($)"
                    defaultValue={o.valueCents !== undefined ? o.valueCents / 100 : ""}
                    style={{ ...input, width: 150 }}
                  />
                  <input
                    name="probability"
                    placeholder="Chance %"
                    defaultValue={
                      o.probability !== undefined ? o.probability * 100 : ""
                    }
                    style={{ ...input, width: 90 }}
                  />
                  <button style={btn}>Save value</button>
                </form>
              </div>

              <details style={{ marginTop: 10 }}>
                <summary style={{ cursor: "pointer", fontSize: 13 }}>
                  Estimate by product and service ({o.lines?.length ?? 0} line
                  {(o.lines?.length ?? 0) === 1 ? "" : "s"}
                  {o.valueBasis === "lines" ? "" : ", none yet"})
                </summary>
                <p style={{ color: C.muted, fontSize: 12, margin: "6px 0" }}>
                  An estimate only. It is not a quotation, a contract, earned or
                  collected money. Leave a money box blank if it is unknown; blank is
                  never counted as zero. A line is paid by a placement fee or a
                  commission, not both.
                </p>
                {(o.lines ?? []).length ? (
                  <ul style={{ fontSize: 12.5, paddingLeft: 18, lineHeight: 1.6 }}>
                    {(o.lines ?? []).map((l) => (
                      <li key={l.id}>
                        {l.quantity} × {l.serviceId.replace(/_/g, " ")}:{" "}
                        {[
                          l.oneTimeCents !== undefined
                            ? `one-time ${dollars(l.oneTimeCents)}`
                            : "",
                          l.recurringMonthlyCents !== undefined
                            ? `${dollars(l.recurringMonthlyCents)}/mo × ${l.recurringMonths ?? 12}`
                            : "",
                          l.placementCents !== undefined
                            ? `placement ${dollars(l.placementCents)}`
                            : "",
                          l.commissionCents !== undefined
                            ? `commission ${dollars(l.commissionCents)}`
                            : "",
                        ]
                          .filter(Boolean)
                          .join(", ") || "value unknown"}
                        <span style={{ color: C.muted }}>
                          {" "}
                          — assumes: {l.assumptions.join("; ")}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <form
                  action={addLineAction}
                  style={{ display: "flex", gap: 6, flexWrap: "wrap" }}
                >
                  <input type="hidden" name="opp" value={o.id} />
                  <select name="service" style={input} defaultValue={o.service ?? ""}>
                    {SERVICES.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                  <input
                    name="quantity"
                    placeholder="Qty"
                    defaultValue="1"
                    style={{ ...input, width: 60 }}
                  />
                  <input
                    name="oneTime"
                    placeholder="One-time $ each"
                    style={{ ...input, width: 130 }}
                  />
                  <input
                    name="monthly"
                    placeholder="Monthly $ each"
                    style={{ ...input, width: 120 }}
                  />
                  <input
                    name="months"
                    placeholder="Months (12)"
                    style={{ ...input, width: 100 }}
                  />
                  <input
                    name="placement"
                    placeholder="Placement fee $"
                    style={{ ...input, width: 120 }}
                  />
                  <input
                    name="commission"
                    placeholder="Commission $ total"
                    style={{ ...input, width: 140 }}
                  />
                  <input
                    name="probability"
                    placeholder="Chance %"
                    style={{ ...input, width: 90 }}
                  />
                  <input
                    name="expectedClose"
                    placeholder="Close date YYYY-MM-DD"
                    style={{ ...input, width: 170 }}
                  />
                  <input
                    name="assumptions"
                    required
                    placeholder="Assumptions (required)"
                    style={{ ...input, width: 260 }}
                  />
                  <button style={btn}>Add line</button>
                </form>
                {(o.lines ?? []).length ? (
                  <form action={clearLinesAction} style={{ marginTop: 6 }}>
                    <input type="hidden" name="opp" value={o.id} />
                    <button style={btn}>Clear estimate</button>
                  </form>
                ) : null}
              </details>

              {money.length ? (
                <ul style={{ margin: "12px 0 0", paddingLeft: 18, fontSize: 12.5 }}>
                  {money.map((r) => (
                    <li key={r.id}>
                      {r.kind} · {r.billing.replace(/_/g, " ")} ·{" "}
                      {dollars(r.amountCents)} · {r.platform} · {r.ref}
                    </li>
                  ))}
                </ul>
              ) : null}
              <form
                action={moneyAction}
                style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}
              >
                <input type="hidden" name="opp" value={o.id} />
                <select name="kind" style={{ ...input, width: 120 }}>
                  <option value="contracted">Contracted</option>
                  <option value="invoiced">Invoiced</option>
                  <option value="earned">Earned</option>
                  <option value="received">Received</option>
                </select>
                <select name="billing" style={{ ...input, width: 140 }}>
                  {[
                    "one_time",
                    "setup",
                    "subscription",
                    "retainer",
                    "commission",
                    "placement_fee",
                  ].map((b) => (
                    <option key={b} value={b}>
                      {b.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
                <input
                  name="dollars"
                  placeholder="Amount ($, monthly if recurring)"
                  style={{ ...input, width: 190 }}
                />
                <select name="platform" style={{ ...input, width: 150 }}>
                  <option value="agency_os">Agency OS</option>
                  <option value="driver_recruitment">Driver recruitment</option>
                </select>
                <input
                  name="ref"
                  placeholder="Invoice, payment or placement reference"
                  style={{ ...input, width: 260 }}
                />
                <button style={btn}>Record revenue</button>
              </form>

              {props.map((p) => (
                <div
                  key={p.id}
                  style={{
                    borderTop: `1px solid ${C.border}`,
                    marginTop: 12,
                    paddingTop: 10,
                  }}
                >
                  <div style={{ fontSize: 13 }}>
                    Proposal: <strong>{p.title}</strong> · {p.status} ·{" "}
                    {dollars(p.totalCents)}
                    {p.provisionalPricing ? (
                      <span style={{ color: C.yellow }}>
                        {" "}
                        · prices a service not yet cleared, cannot be approved
                      </span>
                    ) : null}
                  </div>
                  <pre
                    style={{
                      whiteSpace: "pre-wrap",
                      background: C.field,
                      border: `1px solid ${C.border}`,
                      borderRadius: 6,
                      padding: 10,
                      fontSize: 12,
                      margin: "8px 0",
                    }}
                  >
                    {p.body}
                  </pre>
                  <form
                    action={proposalStepAction}
                    style={{ display: "flex", gap: 6, flexWrap: "wrap" }}
                  >
                    <input type="hidden" name="proposal" value={p.id} />
                    <input
                      name="reason"
                      placeholder="Reason (if declined)"
                      style={{ ...input, width: 200 }}
                    />
                    <button name="step" value="approve" style={primary}>
                      Approve
                    </button>
                    <button name="step" value="sent" style={btn}>
                      I sent it
                    </button>
                    <button name="step" value="accept" style={btn}>
                      Accepted
                    </button>
                    <button name="step" value="decline" style={btn}>
                      Declined
                    </button>
                  </form>
                </div>
              ))}
              <form
                action={proposalAction}
                style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}
              >
                <input type="hidden" name="opp" value={o.id} />
                <input
                  name="title"
                  placeholder="Proposal title"
                  style={{ ...input, width: 200 }}
                />
                <select name="service" style={{ ...input, width: 220 }}>
                  {SERVICES.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
                <input
                  name="description"
                  placeholder="What is delivered"
                  style={{ ...input, width: 220 }}
                />
                <input
                  name="dollars"
                  placeholder="Price ($)"
                  style={{ ...input, width: 100 }}
                />
                <select name="billing" style={{ ...input, width: 130 }}>
                  {[
                    "one_time",
                    "setup",
                    "subscription",
                    "retainer",
                    "commission",
                    "placement_fee",
                  ].map((b) => (
                    <option key={b} value={b}>
                      {b.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
                <button style={btn}>Draft proposal</button>
              </form>
            </Card>
          );
        })
      )}
      <p style={{ color: C.muted, fontSize: 12 }}>
        Pipelines: {PIPELINES.join(", ")}. Personal 1099 work is not tracked here; it
        belongs in the Professional Revenue Center.
      </p>
    </Page>
  );
}
