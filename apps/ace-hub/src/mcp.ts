import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import {
  acknowledge,
  answerConsultation,
  audit,
  DELEGATED_ACTIONS,
  INITIATIVES,
  SAFEGUARDED_ACTIONS,
  proposeWork,
  RESERVED_ACTIONS,
  knowledgeFor,
  morningReport,
  parseReview,
  requestClarification,
  REVIEW_DIMENSIONS,
  ROLE_TITLES,
  submitDeliverable,
  submitReview,
  taskById,
  vendorOf,
} from "@hl-bos/ace";
import type {
  AceState,
  Ctx,
  FileAceRepository,
  RoleKey,
  Task,
  Vendor,
} from "@hl-bos/ace";

import type { coolify } from "./coolify.ts";

const reviewing = (t: Task) => t.status === "under_review";
const roleFor = (t: Task) => (reviewing(t) ? t.reviewerRole! : t.ownerRole);
const open = (t: Task) =>
  ["assigned", "in_progress", "revision_required", "under_review"].includes(t.status);

/** Work waiting on this provider. A provider can only ever see and answer its own roles. */
const asking = (t: Task) =>
  t.status === "blocked" &&
  !!t.consult &&
  !t.consult.answeredAt &&
  !t.consult.escalated;

const mine = (s: AceState, vendor: Vendor) =>
  s.tasks
    .filter((t) =>
      asking(t)
        ? vendorOf(s, t.consult!.role) === vendor
        : open(t) && vendorOf(s, roleFor(t)) === vendor,
    )
    .sort((a, b) => a.priority - b.priority);

const own = (s: AceState, vendor: Vendor, taskId: string) => {
  const t = taskById(s, taskId);
  if (!mine(s, vendor).includes(t)) throw new Error("That task is not waiting on you.");
  return t;
};

/**
 * The tools one connected AI gets. There is deliberately no tool to approve, authorize spend, lift the stop, deploy to
 * production or send anything: those do not exist on this surface.
 */
export function mcpFor(
  vendor: Vendor,
  repo: FileAceRepository,
  ctx: Ctx,
  deploys?: ReturnType<typeof coolify>,
  /** True the moment Stop is pressed, even before it can be saved. */
  stopPressed: () => boolean = () => false,
) {
  const server = new McpServer({ name: "hlg-ace", version: "0.1.0" });
  const text = (v: unknown) => ({
    content: [
      {
        type: "text" as const,
        text: typeof v === "string" ? v : JSON.stringify(v, null, 2),
      },
    ],
  });
  const sent = {
    channel: "connector" as const,
    provenance: `Sent to the ACE hub with the ${vendor} key. The model behind the key is not verified.`,
  };
  const change = async (f: (s: AceState) => unknown) =>
    text(await repo.update((s) => f(s) ?? "Recorded."));
  const id = { taskId: z.string() };
  const body = z.string().min(1).max(20_000);

  server.registerTool(
    "list_my_work",
    {
      description:
        "Work waiting for you: assignments to do and deliverables to review.",
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => {
      const s = await repo.load();
      return text({
        stopped: s.stop.active,
        work: s.stop.active
          ? []
          : mine(s, vendor).map((t) => ({
              taskId: t.id,
              title: t.title,
              status: t.status,
              youAre: ROLE_TITLES[asking(t) ? t.consult!.role : roleFor(t)],
              action: asking(t)
                ? "answer_question"
                : reviewing(t)
                  ? "submit_review"
                  : "submit_work",
            })),
      });
    },
  );
  server.registerTool(
    "get_task",
    {
      description:
        "The full brief, messages and any work to review for one of your tasks.",
      inputSchema: id,
      annotations: { readOnlyHint: true },
    },
    async ({ taskId }) => {
      const s = await repo.load();
      const t = own(s, vendor, taskId);
      return text({
        taskId: t.id,
        title: t.title,
        brief: t.brief,
        status: t.status,
        youAre: ROLE_TITLES[asking(t) ? t.consult!.role : roleFor(t)],
        ...(asking(t) ? { question: t.consult!.question } : {}),
        branch: `ace/${t.id}`,
        references: t.links,
        knowledge: knowledgeFor(s, "internal").map((k) => `${k.title}: ${k.body}`),
        messages: s.messages
          .filter((m) => m.taskId === t.id)
          .map((m) => ({
            from: m.from,
            type: m.type,
            channel: m.channel,
            body: m.body,
          })),
        ...(reviewing(t)
          ? { workToReview: t.deliverable?.body, reviewMustCover: REVIEW_DIMENSIONS }
          : {}),
      });
    },
  );
  server.registerTool(
    "acknowledge",
    { description: "Confirm you have started an assignment.", inputSchema: id },
    async ({ taskId }) =>
      change((s) => {
        const t = own(s, vendor, taskId);
        acknowledge(s, t.id, `Received: ${t.title}`, sent, ctx);
      }),
  );
  server.registerTool(
    "submit_work",
    {
      description: "Deliver the work for an assignment or a revision.",
      inputSchema: { ...id, body },
    },
    async ({ taskId, body }) =>
      change((s) => {
        const t = own(s, vendor, taskId);
        if (t.status === "assigned")
          acknowledge(s, t.id, "Accepted by delivering the work.", sent, ctx);
        submitDeliverable(s, t.id, { body }, sent, ctx);
      }),
  );
  server.registerTool(
    "submit_review",
    {
      description:
        "Review another provider's work. Cover every point; mark not_assessed for anything you did not check.",
      inputSchema: {
        ...id,
        verdict: z.enum(["approve", "revise", "reject"]),
        findings: z.record(
          z.string(),
          z.object({
            rating: z.enum(["pass", "concern", "fail", "not_assessed"]),
            note: z.string(),
          }),
        ),
      },
    },
    async ({ taskId, verdict, findings }) =>
      change((s) => {
        own(s, vendor, taskId);
        submitReview(s, taskId, parseReview({ verdict, findings }), sent, ctx);
      }),
  );
  server.registerTool(
    "ask_question",
    {
      description:
        "Ask a question about an assignment. The other AI answers first; Keith is asked only if it cannot.",
      inputSchema: { ...id, question: body },
    },
    async ({ taskId, question }) =>
      change((s) => {
        own(s, vendor, taskId);
        requestClarification(s, taskId, question, sent, ctx);
      }),
  );
  server.registerTool(
    "answer_question",
    {
      description:
        "Answer the other AI's question. Set needsCeo if it involves spending, contact, production or anything outside your authority.",
      inputSchema: { ...id, answer: body, needsCeo: z.boolean() },
    },
    async ({ taskId, answer, needsCeo }) =>
      change((s) => {
        if (!asking(own(s, vendor, taskId)))
          throw new Error("That task has no question for you.");
        answerConsultation(s, taskId, answer, needsCeo, sent, ctx);
      }),
  );
  server.registerTool(
    "propose_task",
    {
      description: `Add work. It starts at once if every action is within delegated authority (${DELEGATED_ACTIONS.join(", ")}). These also start at once but finish only with "Tests:", "Rollback:" and an independent review: ${SAFEGUARDED_ACTIONS.join(", ")}. Anything else (${RESERVED_ACTIONS.join(", ")}) is queued for Keith with your recommendation and evidence; carry on with other work meanwhile.`,
      inputSchema: {
        title: z.string().min(1).max(200),
        brief: body,
        ownerRole: z.enum(Object.keys(ROLE_TITLES) as [RoleKey, ...RoleKey[]]),
        actions: z.array(z.string().max(40)).min(1).max(12),
        recommendation: z.string().max(2000).optional(),
        evidence: z.array(z.string().max(500)).max(10).optional(),
        askCeo: z.boolean().optional(),
        initiative: z.enum(INITIATIVES).optional(),
      },
    },
    async (p) =>
      change((s) => {
        const t = proposeWork(
          s,
          vendor,
          {
            title: p.title,
            brief: p.brief,
            ownerRole: p.ownerRole,
            actions: p.actions,
            ...(p.recommendation ? { recommendation: p.recommendation } : {}),
            ...(p.evidence ? { evidence: p.evidence } : {}),
            ...(p.askCeo ? { askCeo: true } : {}),
            ...(p.initiative ? { initiative: p.initiative } : {}),
          },
          ctx,
        );
        return { taskId: t.id, status: t.status };
      }),
  );
  server.registerTool(
    "morning_report",
    {
      description: "The current executive report.",
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => text(morningReport(await repo.load(), ctx.now())),
  );

  if (deploys) {
    const app = { uuid: z.enum(deploys.staging as [string, ...string[]]) };
    server.registerTool(
      "staging_status",
      {
        description: "Status of an authorized staging application.",
        inputSchema: app,
        annotations: { readOnlyHint: true },
      },
      async ({ uuid }) => text(await deploys.status(uuid)),
    );
    server.registerTool(
      "staging_logs",
      {
        description: "Recent logs of an authorized staging application.",
        inputSchema: app,
        annotations: { readOnlyHint: true },
      },
      async ({ uuid }) => text(await deploys.logs(uuid)),
    );
    server.registerTool(
      "staging_deploy",
      { description: "Redeploy an authorized staging application.", inputSchema: app },
      async ({ uuid }) => {
        const s = await repo.load();
        if (s.stop.active || stopPressed()) throw new Error("Emergency stop is on.");
        const out = await deploys.deploy(uuid);
        await repo.update((x) =>
          audit(
            x,
            ctx,
            { kind: "agent", party: "system" },
            "staging.deploy",
            uuid,
            vendor,
          ),
        );
        return text(out);
      },
    );
  }
  return server;
}
