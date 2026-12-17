import {
  ASSIST_KINDS,
  ASSIST_LABEL,
  FACT_AREAS,
  KIND_LABEL,
  OUTREACH_KINDS,
  PIPELINES,
  buildPlaybook,
  explainScore,
  meetingBrief,
  talkingPoints,
  priorityOf,
  rankContacts,
  researchChecklist,
  serviceById,
} from "@hl-bos/agency-os";

import {
  assistAction,
  claimAction,
  confirmRoleAction,
  contactAction,
  evidenceAction,
  notFitAction,
  opportunityAction,
  overrideAction,
  recommendAction,
  researchAction,
  verifyAction,
  writeAction,
} from "@/actions/agency";
import { Banner, Empty, Page, btn, primary } from "@/components/agency-ui";
import { C, input } from "@/components/presence-style";
import { Card } from "@/components/ui";
import { FileAgencyRepository } from "@/lib/agency-store";

export const dynamic = "force-dynamic";

const PRIORITY_COLOUR = {
  high: C.green,
  medium: C.yellow,
  low: C.grey,
  needs_research: C.red,
  excluded: C.grey,
} as const;
const PRIORITY_TEXT = {
  high: "High priority",
  medium: "Medium priority",
  low: "Low priority",
  needs_research: "Needs research",
  excluded: "Not a fit",
} as const;

export default async function Prospects({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; err?: string; all?: string }>;
}) {
  const q = await searchParams;
  const s = await new FileAgencyRepository().load();
  const scoreOf = (id: string) => s.scores.find((x) => x.companyId === id);
  const sorted = [...s.companies]
    .filter((c) => !c.disqualified)
    .sort((a, b) => (scoreOf(b.id)?.value ?? -1) - (scoreOf(a.id)?.value ?? -1));
  const shown = q.all ? sorted : sorted.slice(0, 25);

  return (
    <Page
      title="Prospects"
      intro="Best score first, but a company with thin evidence is marked Needs research whatever it scores. Fit, purchasing intent and evidence completeness are shown separately. Facts from a list or the census are inferences until you verify them with a source link; inferred problems are hypotheses, never findings."
    >
      <Banner {...(q.msg ? { msg: q.msg } : {})} {...(q.err ? { err: q.err } : {})} />
      {shown.length === 0 ? (
        <Card title="No prospects yet">
          <Empty>Add some on the Today page.</Empty>
        </Card>
      ) : (
        shown.map((c) => {
          const sc = scoreOf(c.id);
          const pr = sc ? priorityOf(sc) : undefined;
          const contacts = rankContacts(s.contacts.filter((x) => x.companyId === c.id));
          const check = researchChecklist(c, s.contacts);
          const recs = c.recommendations ?? [];
          return (
            <Card
              key={c.id}
              title={`${c.legalName}${c.city ? ` · ${c.city}` : ""}${c.region ? `, ${c.region}` : ""}`}
              sub={
                sc
                  ? `Fit ${sc.fit ?? "unknown"} · Purchasing intent ${sc.intent ?? "unknown"} · Evidence ${sc.completeness ?? 0}% complete`
                  : "Not scored"
              }
            >
              {pr ? (
                <p
                  style={{
                    margin: "0 0 6px",
                    fontSize: 13,
                    color: PRIORITY_COLOUR[pr],
                  }}
                >
                  {PRIORITY_TEXT[pr]}
                  {sc?.override ? ` (set by you: ${sc.override.reason})` : ""}
                </p>
              ) : null}
              {sc ? (
                <p
                  style={{
                    margin: "0 0 10px",
                    color: C.muted,
                    fontSize: 12.5,
                    lineHeight: 1.6,
                  }}
                >
                  {explainScore(sc)}
                </p>
              ) : null}

              <details style={{ marginBottom: 10 }}>
                <summary style={{ cursor: "pointer", fontSize: 13 }}>
                  Research checklist (
                  {check.filter((x) => x.state === "unknown").length} unknown)
                </summary>
                <ul
                  style={{
                    margin: "6px 0 0",
                    paddingLeft: 18,
                    fontSize: 12.5,
                    lineHeight: 1.7,
                  }}
                >
                  {check.map((x) => (
                    <li key={x.topic}>
                      <span
                        style={{
                          color:
                            x.state === "verified"
                              ? C.green
                              : x.state === "inferred"
                                ? C.yellow
                                : C.red,
                        }}
                      >
                        {x.state}
                      </span>{" "}
                      · {x.topic}
                      <span style={{ color: C.muted }}> — {x.detail}</span>
                    </li>
                  ))}
                </ul>
              </details>

              {(() => {
                const pb = buildPlaybook(s, c.id, new Date());
                const col = (k: string) =>
                  k === "verified" ? C.green : k === "inferred" ? C.yellow : C.red;
                return (
                  <details style={{ marginBottom: 10 }}>
                    <summary style={{ cursor: "pointer", fontSize: 13 }}>
                      Business review (what we know, what we infer, what we do not know)
                    </summary>
                    <ul
                      style={{
                        margin: "6px 0 0",
                        paddingLeft: 18,
                        fontSize: 12.5,
                        lineHeight: 1.7,
                      }}
                    >
                      {pb.answers.map((a) => (
                        <li key={a.question}>
                          <b>{a.question}</b>{" "}
                          <span style={{ color: col(a.known) }}>{a.known}</span>
                          {a.findings.map((x, i) => (
                            <div key={i} style={{ color: C.muted }}>
                              <span style={{ color: col(x.known) }}>{x.known}</span> ·{" "}
                              {x.text}
                              {x.url ? ` (${x.url})` : ""}
                            </div>
                          ))}
                          {a.gap ? (
                            <div style={{ color: C.muted }}>To do: {a.gap}</div>
                          ) : null}
                        </li>
                      ))}
                      <li>
                        <b>Every service category</b>
                        {pb.serviceReview.map((r) => (
                          <div key={r.serviceId} style={{ color: C.muted }}>
                            <span style={{ color: col(r.known) }}>{r.known}</span> ·{" "}
                            {r.name}
                            {r.advertisable ? "" : " (internal only)"} · {r.reason}
                          </div>
                        ))}
                      </li>
                      <li>
                        <b>First conversation</b>
                        {pb.conversationFocus.map((x) => (
                          <div key={x} style={{ color: C.muted }}>
                            {x}
                          </div>
                        ))}
                      </li>
                    </ul>
                    <form
                      action={assistAction}
                      style={{
                        display: "flex",
                        gap: 6,
                        flexWrap: "wrap",
                        margin: "8px 0",
                      }}
                    >
                      <input type="hidden" name="company" value={c.id} />
                      <select name="kind" style={input} aria-label="Kind of note">
                        {ASSIST_KINDS.map((k) => (
                          <option key={k} value={k}>
                            {ASSIST_LABEL[k]}
                          </option>
                        ))}
                      </select>
                      <button style={btn}>Prepare (AI only if switched on)</button>
                    </form>
                    {Object.entries(c.briefs ?? {}).map(([k, b]) => (
                      <pre
                        key={k}
                        style={{ whiteSpace: "pre-wrap", fontSize: 12, color: C.muted }}
                      >
                        {b.text}
                        {"\n"}—{" "}
                        {b.writer === "template"
                          ? "template"
                          : `written by ${b.writer}, checked against the recorded facts`}
                        , {b.at.slice(0, 10)}. Advisory only.
                      </pre>
                    ))}
                    <details style={{ marginTop: 6 }}>
                      <summary style={{ cursor: "pointer", fontSize: 12.5 }}>
                        Discovery call talking points and meeting brief (not for
                        sending)
                      </summary>
                      <ul style={{ fontSize: 12.5, lineHeight: 1.6 }}>
                        {talkingPoints(pb).map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                      <pre
                        style={{ whiteSpace: "pre-wrap", fontSize: 12, color: C.muted }}
                      >
                        {meetingBrief(pb)}
                      </pre>
                    </details>
                  </details>
                );
              })()}

              <ul
                style={{
                  margin: "0 0 10px",
                  paddingLeft: 18,
                  fontSize: 12.5,
                  lineHeight: 1.7,
                }}
              >
                {c.facts.map((f, i) => (
                  <li key={i}>
                    <span style={{ color: f.kind === "verified" ? C.green : C.yellow }}>
                      {f.kind}
                    </span>{" "}
                    · {f.area} · {f.statement}
                    {f.claimed === "verified" && f.kind === "inferred" ? (
                      <span style={{ color: C.muted }}>
                        {" "}
                        · source says verified, not yet confirmed here
                      </span>
                    ) : null}
                    {f.sourceUrl ? (
                      <>
                        {" "}
                        ·{" "}
                        <a
                          href={f.sourceUrl}
                          style={{ color: C.link }}
                          target="_blank"
                          rel="noreferrer"
                        >
                          source
                        </a>
                      </>
                    ) : null}
                    {f.kind === "inferred" ? (
                      <form
                        action={verifyAction}
                        style={{ display: "inline-flex", gap: 6, marginLeft: 8 }}
                      >
                        <input type="hidden" name="company" value={c.id} />
                        <input type="hidden" name="fact" value={i} />
                        <input
                          name="url"
                          placeholder="https://… where you confirmed it"
                          style={{
                            ...input,
                            width: 240,
                            padding: "3px 6px",
                            fontSize: 12,
                          }}
                        />
                        <button style={{ ...btn, padding: "3px 8px" }}>Verify</button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>

              <div
                style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}
              >
                {c.website ? (
                  <form action={researchAction}>
                    <input type="hidden" name="company" value={c.id} />
                    <button style={btn}>Research their website</button>
                  </form>
                ) : null}
                <form action={recommendAction}>
                  <input type="hidden" name="company" value={c.id} />
                  <button style={btn}>Recommend services</button>
                </form>
              </div>

              {recs.length ? (
                <ul
                  style={{
                    margin: "0 0 10px",
                    paddingLeft: 18,
                    fontSize: 12.5,
                    lineHeight: 1.7,
                  }}
                >
                  {recs.map((r) => (
                    <li key={r.serviceId}>
                      <strong>{serviceById(r.serviceId)?.name ?? r.serviceId}</strong>{" "}
                      <span
                        style={{
                          color: r.confidence === "verified" ? C.green : C.yellow,
                        }}
                      >
                        ({r.confidence}, from {r.source})
                      </span>
                      <span style={{ color: C.muted }}> — {r.reason} </span>
                      <span style={{ color: r.advertisable ? C.green : C.muted }}>
                        {r.advertisable
                          ? "cleared for outreach"
                          : "internal only, not cleared for outreach"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}

              {contacts.map(({ contact: ct, roleClass, note }) => (
                <div key={ct.id} style={{ fontSize: 13, marginBottom: 8 }}>
                  <div>
                    {ct.fullName ?? "Contact"}
                    {ct.roleTitle ? `, ${ct.roleTitle}` : ""} · {ct.email ?? "no email"}{" "}
                    <span style={{ color: C.muted }}>
                      ({roleClass}; {note})
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      flexWrap: "wrap",
                      alignItems: "center",
                      marginTop: 4,
                    }}
                  >
                    {ct.roleTitle && !ct.roleVerified ? (
                      <form
                        action={confirmRoleAction}
                        style={{ display: "flex", gap: 6, flexWrap: "wrap" }}
                      >
                        <input type="hidden" name="contact" value={ct.id} />
                        <input
                          name="url"
                          placeholder="https://… page that shows their role"
                          style={{
                            ...input,
                            width: 240,
                            padding: "3px 6px",
                            fontSize: 12,
                          }}
                        />
                        <button style={btn}>Confirm role</button>
                      </form>
                    ) : null}
                    {ct.email && !s.suppressions.some((x) => x.email === ct.email) ? (
                      <form
                        action={writeAction}
                        style={{
                          display: "flex",
                          gap: 6,
                          alignItems: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        <input type="hidden" name="company" value={c.id} />
                        <input type="hidden" name="contact" value={ct.id} />
                        <select
                          name="kind"
                          style={{ ...input, width: 220, padding: "4px 6px" }}
                        >
                          {OUTREACH_KINDS.map((k) => (
                            <option key={k} value={k}>
                              {KIND_LABEL[k]}
                            </option>
                          ))}
                        </select>
                        <label style={{ fontSize: 12, color: C.muted }}>
                          <input type="checkbox" name="ai" /> AI writer
                        </label>
                        <button style={primary}>Write for my approval</button>
                      </form>
                    ) : (
                      <span style={{ color: C.red }}>do not contact</span>
                    )}
                  </div>
                </div>
              ))}

              <details style={{ margin: "8px 0" }}>
                <summary style={{ cursor: "pointer", fontSize: 13 }}>
                  Add evidence, a contact, an opportunity, or override the priority
                </summary>
                <form
                  action={evidenceAction}
                  style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}
                >
                  <input type="hidden" name="company" value={c.id} />
                  <select name="area" style={{ ...input, width: 150 }}>
                    {FACT_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                  <input
                    name="statement"
                    placeholder="What you found"
                    style={{ ...input, width: 300 }}
                  />
                  <input
                    name="url"
                    placeholder="https://… source"
                    style={{ ...input, width: 240 }}
                  />
                  <button style={btn}>Add evidence</button>
                </form>
                <form
                  action={contactAction}
                  style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}
                >
                  <input type="hidden" name="company" value={c.id} />
                  <input
                    name="name"
                    placeholder="Name"
                    style={{ ...input, width: 150 }}
                  />
                  <input
                    name="role"
                    placeholder="Role"
                    style={{ ...input, width: 170 }}
                  />
                  <input
                    name="email"
                    placeholder="Business email"
                    style={{ ...input, width: 200 }}
                  />
                  <input
                    name="source"
                    placeholder="Where from"
                    style={{ ...input, width: 140 }}
                  />
                  <input
                    name="url"
                    placeholder="https://… (optional)"
                    style={{ ...input, width: 190 }}
                  />
                  <button style={btn}>Add contact</button>
                </form>
                <form
                  action={opportunityAction}
                  style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}
                >
                  <input type="hidden" name="company" value={c.id} />
                  <select name="pipeline" style={{ ...input, width: 220 }}>
                    {PIPELINES.map((p) => (
                      <option key={p} value={p}>
                        {p.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                  <input
                    name="service"
                    placeholder="Service id (optional)"
                    style={{ ...input, width: 200 }}
                  />
                  <button style={btn}>Open opportunity</button>
                </form>
                <form
                  action={overrideAction}
                  style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}
                >
                  <input type="hidden" name="company" value={c.id} />
                  <select name="priority" style={{ ...input, width: 170 }}>
                    <option value="auto">Computed (clear override)</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                    <option value="needs_research">Needs research</option>
                  </select>
                  <input
                    name="reason"
                    placeholder="Why you are overriding"
                    style={{ ...input, width: 300 }}
                  />
                  <button style={btn}>Set priority</button>
                </form>
              </details>

              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                {!c.claimedBy ? (
                  <form action={claimAction}>
                    <input type="hidden" name="company" value={c.id} />
                    <button style={btn}>Claim for HSCS</button>
                  </form>
                ) : (
                  <span style={{ color: C.muted, fontSize: 12.5 }}>
                    Claimed by {c.claimedBy}
                  </span>
                )}
                <form
                  action={notFitAction}
                  style={{ display: "flex", gap: 6, flexWrap: "wrap" }}
                >
                  <input type="hidden" name="company" value={c.id} />
                  <input
                    name="why"
                    placeholder="Why it is not a fit"
                    style={{ ...input, width: 200, padding: "4px 6px", fontSize: 12 }}
                  />
                  <button style={btn}>Not a fit</button>
                </form>
              </div>
            </Card>
          );
        })
      )}
      {!q.all && sorted.length > 25 ? (
        <a href="/agency/prospects?all=1" style={{ color: C.link, fontSize: 13 }}>
          Show all {sorted.length}
        </a>
      ) : null}
    </Page>
  );
}
