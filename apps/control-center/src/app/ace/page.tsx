import {
  catalogProducts,
  commandCenter,
  EMPLOYEES,
  exportPacket,
  morningReport,
  parseActivityLog,
  ROLE_TITLES,
  type AceState,
  type Task,
} from "@hl-bos/ace";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { Suspense } from "react";

import {
  assignAction,
  cancelAction,
  decideAction,
  employeeAction,
  inboxAction,
  initiativeAction,
  packetAction,
  pilotAction,
  replyAction,
  resumeAction,
  startWorkAction,
  stopAction,
  unblockAction,
  vendorAction,
} from "@/actions/ace";
import { Banner, btn, primary } from "@/components/agency-ui";
import { PortfolioPanel } from "@/components/portfolio-panel";
import { C, input } from "@/components/presence-style";
import { Card, Empty, Row } from "@/components/ui";
import { FileAceRepository } from "@/lib/ace-store";
import { FileAgencyRepository } from "@/lib/agency-store";
import { bdmBrief } from "@/lib/bdm";
import { REPO_ROOT } from "@/lib/shell";
import { lifecycleRepo } from "@/lib/ventures";

export const dynamic = "force-dynamic";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const words = (s: string) => s.replaceAll("_", " ");
const small = {
  fontSize: 12,
  color: C.muted,
  margin: "3px 0",
  lineHeight: 1.5,
} as const;
const item = {
  padding: "10px 0",
  borderBottom: "1px solid #1c2128",
  overflowWrap: "anywhere",
} as const;
const actions = {
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
  marginTop: 6,
  alignItems: "center",
} as const;
const two = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))",
  columnGap: 16,
  alignItems: "start",
} as const;

/** Only offer the packet when the task is actually waiting for a reply. */
function packetFor(s: AceState, id: string): string | undefined {
  try {
    return exportPacket(s, id).markdown;
  } catch {
    return undefined;
  }
}

/** Venture Studio opportunities that have a prospectus, for the initiative list. */
async function ventures() {
  try {
    const s = await lifecycleRepo().load();
    return [...new Map(s.prospectuses.map((p) => [p.key, p.name]))];
  } catch {
    return [];
  }
}

async function activityLog() {
  try {
    const file = path.join(REPO_ROOT, "docs/ai-collaboration/activity-log.jsonl");
    return { entries: parseActivityLog(await readFile(file, "utf8")) };
  } catch {
    return { entries: null };
  }
}

function TaskLine({ s, t, note }: { s: AceState; t: Task; note?: string }) {
  const packet = packetFor(s, t.id);
  return (
    <div style={item}>
      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{t.title}</div>
      <p style={small}>
        {words(t.status)} · {ROLE_TITLES[t.ownerRole]}
        {t.reviewerRole ? `, reviewed by ${ROLE_TITLES[t.reviewerRole]}` : ""} ·{" "}
        {t.division}
        {t.assurance ? ` · assurance: ${t.assurance}` : ""}
      </p>
      {note ? <p style={small}>{note}</p> : null}
      {t.deliverable ? (
        <details>
          <summary style={{ ...small, cursor: "pointer" }}>
            Read the deliverable ({words(t.deliverable.channel)})
          </summary>
          <pre style={{ whiteSpace: "pre-wrap", fontSize: 12, lineHeight: 1.55 }}>
            {t.deliverable.body}
          </pre>
        </details>
      ) : null}
      {packet ? (
        <details>
          <summary style={{ ...small, cursor: "pointer" }}>
            Packet to copy into ChatGPT or Claude
          </summary>
          <textarea
            readOnly
            rows={10}
            defaultValue={packet}
            aria-label={`Packet for ${t.title}`}
            style={input}
          />
          <form action={packetAction} style={actions}>
            <input type="hidden" name="id" value={t.id} />
            <button style={btn}>Save this packet to the repository</button>
          </form>
        </details>
      ) : null}
      {t.status === "blocked" ? (
        <form action={unblockAction} style={actions}>
          <input type="hidden" name="id" value={t.id} />
          <input
            name="answer"
            aria-label="Your answer"
            placeholder="Your answer"
            style={{ ...input, maxWidth: 360 }}
          />
          <button style={btn}>Send back to work</button>
        </form>
      ) : null}
      {t.status !== "completed" ? (
        <div style={actions}>
          {t.status === "approved" && !note ? (
            <form action={assignAction}>
              <input type="hidden" name="id" value={t.id} />
              <button style={primary}>Assign</button>
            </form>
          ) : null}
          <form action={cancelAction}>
            <input type="hidden" name="id" value={t.id} />
            <button style={btn}>Cancel</button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

export default async function AcePage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; err?: string }>;
}) {
  const log = await activityLog();
  const opportunities = await ventures();
  const { msg, err } = await searchParams;
  const s = await new FileAceRepository().load();
  const v = commandCenter(s, new Date());
  const agency = await new FileAgencyRepository().load();
  const bdm = bdmBrief(agency, new Date());
  const revenue = agency.revenue ?? [];
  const received = revenue
    .filter((r) => r.kind === "received")
    .reduce((a, r) => a + r.amountCents, 0);

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px 64px" }}>
      <a href="/" style={{ color: C.link, fontSize: 13, textDecoration: "none" }}>
        ← Console
      </a>
      <h1 style={{ margin: "8px 0 4px", fontSize: 22 }}>AI Command Center</h1>
      <p style={{ ...small, fontSize: 13, marginBottom: 14 }}>
        Your AI team&apos;s shared record. No AI service is connected: nothing here runs
        on its own or costs money. Work moves when you carry a packet to ChatGPT or
        Claude and bring the reply back.
      </p>
      <Banner {...(msg ? { msg } : {})} {...(err ? { err } : {})} />
      {!v.auditIntact ? (
        <Banner err="The history log has been altered outside this console. Do not rely on it." />
      ) : null}

      <Suspense fallback={<p style={small}>Reading the portfolio from GitHub…</p>}>
        <PortfolioPanel />
      </Suspense>

      <Card
        title={v.stop.active ? "Emergency stop is ON" : "Emergency stop"}
        sub="Stops every AI role from starting or continuing work. Your own decisions still work."
      >
        {v.stop.active ? (
          <form action={resumeAction} style={actions}>
            <span style={{ color: C.red, fontSize: 13 }}>Stopped: {v.stop.reason}</span>
            <button style={btn}>Resume AI work</button>
          </form>
        ) : (
          <form action={stopAction} style={actions}>
            <input
              name="reason"
              aria-label="Reason"
              placeholder="Reason (optional)"
              style={{ ...input, maxWidth: 360 }}
            />
            <button style={{ ...btn, background: "#8e1519", borderColor: "#f85149" }}>
              Stop all AI work
            </button>
          </form>
        )}
      </Card>

      <Card
        title="Your decisions"
        sub="Nothing in these categories starts without you."
      >
        {v.decisions.length === 0 ? (
          <Empty>No decision is waiting.</Empty>
        ) : (
          v.decisions.map((a) => (
            <div key={a.id} style={item}>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{a.summary}</div>
              <p style={small}>
                {a.categories.map(words).join(", ")}.{" "}
                {s.tasks.find((t) => t.id === a.taskId)?.brief}
              </p>
              <p style={small}>
                Recommendation: {a.recommendation ?? "none recorded"}
                {a.evidence?.length ? ` · Evidence: ${a.evidence.join("; ")}` : ""}
              </p>
              <form action={decideAction} style={actions}>
                <input type="hidden" name="id" value={a.id} />
                <button name="choice" value="approve" style={primary}>
                  Approve
                </button>
                <input
                  name="reason"
                  aria-label="Reason"
                  placeholder="Reason (needed to reject)"
                  style={{ ...input, maxWidth: 320 }}
                />
                <button name="choice" value="reject" style={btn}>
                  Reject
                </button>
              </form>
            </div>
          ))
        )}
      </Card>

      {s.tasks.length === 0 ? (
        <Card
          title="Start here"
          sub="The first collaboration: can the storefront sell HomeHuddle?"
        >
          <form action={pilotAction}>
            <button style={primary}>Load the pilot</button>
          </form>
          <p style={small}>
            The assessment was written by Claude. The parts spoken for ChatGPT are
            rehearsals and are labelled that way.
          </p>
        </Card>
      ) : null}

      <Card
        title="Business Development Manager: today"
        sub="From your Agency records. No AI is used and nothing is sent."
      >
        {!bdm.hasData ? (
          <Empty>
            The Agency has no companies on record, so there is nothing to work from yet.
          </Empty>
        ) : (
          <>
            {bdm.counts.map(([k, n]) => (
              <Row key={k} k={k} v={String(n)} />
            ))}
            {(
              [
                ["High priority, not yet claimed", bdm.unclaimed],
                ["Follow-ups due", bdm.followUps],
                ["Drafts to approve in the Agency", bdm.drafts],
              ] as const
            ).map(([title, lines]) =>
              lines.length ? (
                <div key={title} style={item}>
                  <p style={small}>{title}</p>
                  {lines.map((l) => (
                    <div key={l} style={{ fontSize: 13 }}>
                      {l}
                    </div>
                  ))}
                </div>
              ) : null,
            )}
          </>
        )}
      </Card>

      <Card
        title="AI employees"
        sub="Ten positions on one framework. They draft and analyse only."
      >
        {EMPLOYEES.map((e) => {
          const on = s.activeEmployees.includes(e.id);
          return (
            <div key={e.id} style={item}>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                {e.id} {e.title} · {on ? "scheduled" : "off"}
              </div>
              <p style={small}>{e.mission}</p>
              <div style={actions}>
                <form action={employeeAction}>
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="active" value={on ? "" : "1"} />
                  <button style={btn}>{on ? "Switch off" : "Switch on"}</button>
                </form>
                {e.workflows.map((w) => (
                  <form key={w.key} action={startWorkAction}>
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="workflow" value={w.key} />
                    <button style={btn}>Start: {w.title.split(": ")[1]}</button>
                  </form>
                ))}
              </div>
            </div>
          );
        })}
        <p style={small}>
          &quot;Scheduled&quot; takes effect on the cloud hub, which is not deployed
          yet. Start works here now.
        </p>
      </Card>

      <Card title="Report" sub="What this record shows right now.">
        <details>
          <summary style={{ ...small, cursor: "pointer" }}>Read the report</summary>
          <pre style={{ whiteSpace: "pre-wrap", fontSize: 12, lineHeight: 1.55 }}>
            {morningReport(s, new Date())}
          </pre>
        </details>
      </Card>

      <div style={two}>
        <div>
          <Card title="Current assignments">
            {v.assignments.length === 0 ? (
              <Empty>Nothing is assigned.</Empty>
            ) : (
              v.assignments.map((t) => <TaskLine key={t.id} s={s} t={t} />)
            )}
          </Card>
          <Card title="Approved, not yet assigned">
            {v.notStarted.length === 0 ? (
              <Empty>Nothing is waiting to be assigned.</Empty>
            ) : (
              v.notStarted.map(({ task, waitingOn }) => (
                <TaskLine
                  key={task.id}
                  s={s}
                  t={task}
                  {...(waitingOn.length
                    ? { note: `Waiting on: ${waitingOn.join(", ")}` }
                    : {})}
                />
              ))
            )}
          </Card>
          <Card title="Blocked">
            {v.blocked.length === 0 ? (
              <Empty>Nothing is blocked.</Empty>
            ) : (
              v.blocked.map((t) => (
                <TaskLine key={t.id} s={s} t={t} note={t.blockedReason ?? ""} />
              ))
            )}
          </Card>
          <Card title="Completed deliverables">
            {v.completed.length === 0 ? (
              <Empty>Nothing has been completed.</Empty>
            ) : (
              v.completed.map((t) => (
                <TaskLine
                  key={t.id}
                  s={s}
                  t={t}
                  {...(t.assurance === "simulated"
                    ? {
                        note: "Completed in rehearsal. No independent reviewer has read it.",
                      }
                    : {})}
                />
              ))
            )}
          </Card>
        </div>
        <div>
          <Card
            title="Bring a reply back"
            sub="Paste the whole answer, including its ace-reply block."
          >
            <form action={replyAction}>
              <textarea
                name="reply"
                rows={6}
                aria-label="Reply from ChatGPT or Claude"
                style={input}
              />
              <div style={actions}>
                <button style={primary}>Record reply</button>
              </div>
            </form>
            <form action={inboxAction} style={actions}>
              <button style={btn}>Check the repository inbox</button>
            </form>
          </Card>
          <Card title="Spending">
            <Row
              k="Authorized AI budget"
              v={v.spend.authorizedCents ? money(v.spend.authorizedCents) : "none"}
            />
            <Row k="Spent this month" v={money(v.spend.spentCents)} />
            <Row k="OpenAI" v={money(v.spend.byVendor.openai)} />
            <Row k="Anthropic" v={money(v.spend.byVendor.anthropic)} />
            <p style={small}>
              Paid AI is not connected to this console. This covers the AI Collaboration
              Engine only.
            </p>
          </Card>
          <Card
            title="Revenue"
            sub="Money recorded as received in the Agency Revenue Center."
          >
            {revenue.length === 0 ? (
              <Empty>No revenue has been recorded. ACE has produced none.</Empty>
            ) : (
              <Row k="Received" v={money(received)} />
            )}
          </Card>
          <Card title="Divisions and projects">
            {v.projects.length === 0 ? <Empty>No projects yet.</Empty> : null}
            {Object.entries(v.divisions).map(([d, n]) => (
              <Row key={d} k={d} v={`${n} open`} />
            ))}
            {v.projects.map((p) => (
              <Row key={p.id} k={p.id} v={`${p.completed} of ${p.total} done`} />
            ))}
            <form action={initiativeAction} style={{ marginTop: 12 }}>
              <input
                name="name"
                aria-label="Initiative name"
                placeholder="New initiative name"
                style={input}
              />
              <select
                name="product"
                aria-label="Catalog product"
                style={{ ...input, marginTop: 6 }}
              >
                <option value="">No catalog product yet</option>
                {opportunities.map(([key, name]) => (
                  <option key={key} value={`venture:${key}`}>
                    Venture: {name}
                  </option>
                ))}
                {catalogProducts().map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.name} ({words(p.readiness)})
                  </option>
                ))}
              </select>
              <input
                name="division"
                aria-label="Division"
                placeholder="Division (Software Ventures)"
                style={{ ...input, marginTop: 6 }}
              />
              <div style={actions}>
                <button style={btn}>Plan opportunity to revenue</button>
              </div>
            </form>
          </Card>
          <Card
            title="AI roles"
            sub="Roles, not subscriptions. Choose which provider speaks for each."
          >
            {v.agents.map((a) => (
              <form
                key={a.role}
                action={vendorAction}
                style={{ ...actions, justifyContent: "space-between" }}
              >
                <input type="hidden" name="role" value={a.role} />
                <span style={{ fontSize: 13 }}>
                  {a.title}
                  {a.active ? ` · ${a.active} active` : ""}
                </span>
                <span style={{ display: "flex", gap: 6 }}>
                  <select
                    name="vendor"
                    aria-label={`Provider for ${a.title}`}
                    defaultValue={a.vendor}
                    key={a.vendor}
                    style={{ ...input, width: "auto" }}
                  >
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                  </select>
                  <button style={btn}>Save</button>
                </span>
              </form>
            ))}
          </Card>
        </div>
      </div>

      <Card
        title="Communication log"
        sub="Newest first. The label says how each message really travelled."
      >
        {v.log.length === 0 ? (
          <Empty>No messages yet.</Empty>
        ) : (
          v.log.map((m) => (
            <div key={m.id} style={item}>
              <p
                style={{
                  ...small,
                  color: m.channel === "simulated" ? C.yellow : C.muted,
                }}
              >
                {m.at.slice(0, 16).replace("T", " ")} UTC ·{" "}
                {m.channel === "simulated" ? "SIMULATED" : words(m.channel)} ·{" "}
                {m.fromTitle} → {m.toTitle} · {words(m.type)}
              </p>
              <div style={{ fontSize: 12.5, whiteSpace: "pre-wrap" }}>
                {m.body.length > 280 ? `${m.body.slice(0, 280)}…` : m.body}
              </div>
              <p style={small}>
                {m.task}. {m.provenance}
              </p>
            </div>
          ))
        )}
      </Card>
      <Card title="Decided without asking: the activity log">
        {log.entries === null ? (
          <Empty>The activity log could not be read.</Empty>
        ) : (
          log.entries
            .slice(-15)
            .reverse()
            .map((a) => (
              <div key={a.at + a.summary} style={item}>
                <div>{a.summary}</div>
                <p style={small}>
                  {a.at.slice(0, 16).replace("T", " ")} UTC · {a.by} · {a.kind} ·{" "}
                  {a.evidence}
                </p>
              </div>
            ))
        )}
      </Card>
    </main>
  );
}
