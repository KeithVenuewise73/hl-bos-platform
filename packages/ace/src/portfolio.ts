/**
 * The collaboration dashboard: one Markdown page generated from a data file and the mailbox, readable on a phone.
 *
 * It shows what is recorded and nothing else. A missing fact reads "not recorded", and a claim of verification or of a
 * passed gate without evidence is refused rather than shown. Revenue appears only with its source.
 */
import { problemsIn, reportedOwnerDecisions, type Loop } from "./loop.ts";

export const TASK_STATES = [
  "proposed",
  "approved",
  "executing",
  "in_review",
  "verified",
] as const;

/** What must be answered before a product can be called commercially ready. */
export const PRODUCT_GATES = [
  "qa",
  "security",
  "privacy",
  "legal",
  "hosting",
  "onboarding",
  "pricing",
  "payment_test",
  "storefront",
  "sales_collateral",
  "marketing",
  "support",
  "operational_owner",
] as const;

/** The equivalent for something used only inside the company. */
export const INTERNAL_GATES = [
  "owner",
  "access",
  "backup",
  "support",
  "documentation",
] as const;

export interface Gate {
  kind: string;
  requirement: "required" | "optional" | "not_applicable";
  state: "passed" | "open";
  owner?: string;
  evidence?: string;
  date?: string;
  blocker?: string;
  /** Required when not applicable. */
  reason?: string;
}

export interface PortfolioTask {
  title: string;
  state: (typeof TASK_STATES)[number];
  assignee?: string;
  reviewer?: string;
  issue?: number;
  evidence?: string;
  blocker?: string;
  nextAction?: string;
  /** The execution loop, when the task runs through one. */
  loop?: Loop;
}

export interface Project {
  name: string;
  /** A candidate is something not yet approved for adoption. */
  kind: "product" | "internal" | "candidate";
  owner?: string;
  tasks: PortfolioTask[];
  gates?: Gate[];
  /** Evidence links. Absent means not shown to be so. */
  engineeringComplete?: string;
  deploymentReady?: string;
  live?: string;
  launchApproved?: { by: string; date: string };
  revenue?: {
    customers: number;
    amountCents: number;
    firstSale?: string;
    source: string;
  };
}

export interface Portfolio {
  projects: Project[];
  approvals?: { question: string; effect: string; link?: string }[];
}

/** What the mailbox shows right now. */
export interface MailboxView {
  repo: string;
  issues: { number: number; title: string; status?: string }[];
  activity: { key: string; status: string; at: string }[];
}

/** The completion gate: a task with a loop is verified only once the loop says complete. */
export const unfinishedCompletion = (t: PortfolioTask): boolean =>
  t.state === "verified" && !!t.loop && t.loop.stage !== "complete";

const gatesFor = (p: Project) =>
  p.kind === "internal" ? INTERNAL_GATES : PRODUCT_GATES;

export function check(data: Portfolio): Portfolio {
  const problems: string[] = [];
  // The file is hand-edited JSON, so the types promise nothing about it.
  for (const p of data.projects) {
    if (!["product", "internal", "candidate"].includes(p.kind))
      problems.push(`${p.name}: unknown kind "${p.kind}"`);
    for (const t of p.tasks) {
      if (!TASK_STATES.includes(t.state))
        problems.push(`${t.title}: unknown state "${t.state}"`);
      if (
        t.state === "verified" &&
        (!t.evidence || !t.assignee || !t.reviewer || t.reviewer === t.assignee)
      )
        problems.push(
          `${t.title}: verified needs evidence, an assignee and a different reviewer`,
        );
      const broken = t.loop ? problemsIn(t.loop) : undefined;
      if (broken) problems.push(`${t.title}: ${broken}`);
      if (unfinishedCompletion(t))
        problems.push(`${t.title}: not verified until its loop is complete`);
    }
    for (const g of p.gates ?? []) {
      const known = (gatesFor(p) as readonly string[]).includes(g.kind);
      if (!known) problems.push(`${p.name}: unknown gate "${g.kind}"`);
      if (!["required", "optional", "not_applicable"].includes(g.requirement))
        problems.push(
          `${p.name}: gate ${g.kind} must be required, optional or not_applicable`,
        );
      if (!["passed", "open"].includes(g.state))
        problems.push(`${p.name}: gate ${g.kind} must be passed or open`);
      if (g.state === "passed" && !g.evidence)
        problems.push(`${p.name}: gate ${g.kind} passed without evidence`);
      if (g.requirement === "not_applicable" && !g.reason)
        problems.push(`${p.name}: gate ${g.kind} needs a reason to be not applicable`);
    }
    const r = p.revenue;
    const count = (n: unknown) => Number.isInteger(n) && (n as number) >= 0;
    if (r && !(r.source && count(r.customers) && count(r.amountCents)))
      problems.push(
        `${p.name}: revenue needs a source and whole numbers for customers and amountCents`,
      );
  }
  if (problems.length)
    throw new Error(`The portfolio file is not usable:\n${problems.join("\n")}`);
  return data;
}

/** Gates not yet settled. One that was never written down counts as unsettled. */
export function unsettled(p: Project): string[] {
  return gatesFor(p).filter((kind) => {
    const g = p.gates?.find((x) => x.kind === kind);
    if (!g) return true;
    return g.requirement === "required" && g.state !== "passed";
  });
}

export function filters(projects: readonly Project[]) {
  const products = projects.filter((p) => p.kind === "product");
  const names = (f: (p: Project) => unknown) => products.filter(f).map((p) => p.name);
  const earning = (p: Project) => (p.revenue?.amountCents ?? 0) > 0;
  return {
    "Ready to launch": names(
      (p) => !p.live && p.engineeringComplete && unsettled(p).length === 0,
    ),
    "Completed, not market ready": names(
      (p) => p.engineeringComplete && unsettled(p).length > 0,
    ),
    "Live, no revenue recorded": names((p) => p.live && !earning(p)),
    "Revenue generating": names(earning),
  };
}

const line = (s: string) => s.replace(/\s+/g, " ").trim();
const or = (s: string | undefined) => (s ? line(s) : "not recorded");
const link = (label: string, url: string | undefined) =>
  url ? `[${label}](${url})` : "not recorded";
const list = (rows: string[], none = "None recorded.") =>
  rows.length ? rows.map((r) => `- ${r}`).join("\n") : none;
const words = (s: string) => s.replaceAll("_", " ");

export function render(data: Portfolio, box: MailboxView, asOf: Date): string {
  const { projects } = check(data);
  const issue = (n: number) => `[#${n}](https://github.com/${box.repo}/issues/${n})`;
  const statusOf = (n: number) => box.issues.find((i) => i.number === n)?.status;
  const tasks = projects.flatMap((p) => p.tasks.map((t) => ({ p, t })));
  const needs = [
    ...(data.approvals ?? []).map(
      (a) =>
        `**${line(a.question)}** Approving: ${line(a.effect)}${a.link ? ` ([link](${a.link}))` : ""}`,
    ),
    ...box.issues
      .filter((i) => i.status === "needs-owner")
      .map((i) => `${issue(i.number)} ${line(i.title)}: the mailbox says it needs you`),
  ];

  const queued = tasks.flatMap(({ p, t }) =>
    t.loop && ["exception", "owner_gate"].includes(t.loop.stage)
      ? [
          `${line(p.name)}: ${line(t.title)}. ${words(t.loop.stage)}: ${line(t.loop.nextAction)}`,
        ]
      : [],
  );
  const running = (l: Loop) => {
    const last = l.history.at(-1);
    const decisions = reportedOwnerDecisions(l).length
      ? "\n  - owner decision: reported, not authenticated; this record authorizes nothing"
      : "";
    return `\n  - loop: ${words(l.stage)} · with: ${line(l.owner)} · failures: ${l.failures} · next: ${line(l.nextAction)}${last ? `\n  - last: ${last.at.slice(0, 16).replace("T", " ")} UTC · ${line(last.by)}: ${line(last.note)}${last.evidence ? ` ([evidence](${last.evidence}))` : ""}` : ""}${decisions}`;
  };

  const project = (p: Project) =>
    [
      `### ${line(p.name)}`,
      `${p.kind === "candidate" ? "Candidate, adoption not approved" : p.kind} · owner: ${or(p.owner)}`,
      list(
        p.tasks.map((t) => {
          const mailbox = t.issue ? statusOf(t.issue) : undefined;
          return [
            `**${line(t.title)}**: ${words(t.state)}`,
            `  - assignee: ${or(t.assignee)} · reviewer: ${or(t.reviewer)}`,
            `  - ${t.issue ? `mailbox ${issue(t.issue)}${mailbox ? ` (${mailbox})` : ""} · ` : ""}evidence: ${link("open", t.evidence)}`,
            `  - next: ${or(t.nextAction)}${t.blocker ? `\n  - blocked: ${line(t.blocker)}` : ""}${t.loop ? running(t.loop) : ""}`,
          ].join("\n");
        }),
        "No tasks recorded.",
      ),
    ].join("\n\n");

  const readiness = (p: Project) => {
    const open = unsettled(p);
    const total = gatesFor(p).length;
    const gates = list(
      (p.gates ?? []).map(
        (g) =>
          `${words(g.kind)}: ${g.requirement === "not_applicable" ? `not applicable (${line(g.reason!)})` : `${g.requirement}, ${g.state}`} · owner: ${or(g.owner)} · evidence: ${link("open", g.evidence)} · date: ${or(g.date)}${g.blocker ? ` · blocked: ${line(g.blocker)}` : ""}`,
      ),
    );
    const money = p.revenue
      ? `$${(p.revenue.amountCents / 100).toFixed(2)} from ${p.revenue.customers} customer(s), first sale ${or(p.revenue.firstSale)} (source: ${line(p.revenue.source)})`
      : "not recorded";
    const head =
      p.kind === "internal"
        ? [
            `Engineering complete: ${link("evidence", p.engineeringComplete)}`,
            `Operational readiness: ${total - open.length} of ${total} settled`,
          ]
        : [
            `Engineering complete: ${link("evidence", p.engineeringComplete)}`,
            `Deployment ready: ${link("evidence", p.deploymentReady)}`,
            `Commercially ready: ${total - open.length} of ${total} gates settled`,
            `Actual revenue: ${money}`,
            `Launch approval: ${p.launchApproved ? `${line(p.launchApproved.by)}, ${p.launchApproved.date}` : "not given"}`,
          ];
    return [
      `### ${line(p.name)}`,
      list(head),
      `Not settled: ${open.map(words).join(", ") || "none"}`,
      gates,
    ].join("\n\n");
  };

  return `${[
    "# HLG collaboration dashboard",
    `Content as of ${asOf.toISOString().slice(0, 16).replace("T", " ")} UTC. Generated: edit portfolio.json, not this page. Usage is not measured here.`,
    "## Needs Keith",
    list(needs, "Nothing recorded."),
    "## Exception queue",
    list(queued, "Empty."),
    "## Blocked",
    list(
      tasks
        .filter(({ t }) => t.blocker)
        .map(({ p, t }) => `${line(p.name)}: ${line(t.title)}. ${line(t.blocker!)}`),
      "Nothing recorded.",
    ),
    "## Projects",
    ...projects.map(project),
    "## Market readiness",
    list(
      Object.entries(filters(projects)).map(
        ([name, found]) => `${name}: ${found.map(line).join(", ") || "none"}`,
      ),
    ),
    ...projects.filter((p) => p.kind !== "candidate").map(readiness),
    "## Activity",
    list(
      [...box.activity]
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 15)
        .map(
          (a) => `${a.at.slice(0, 16).replace("T", " ")} UTC · ${a.key} · ${a.status}`,
        ),
    ),
  ].join("\n\n")}\n`;
}
