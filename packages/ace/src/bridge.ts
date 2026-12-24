import { createHash } from "node:crypto";

import {
  acknowledge,
  requestClarification,
  submitDeliverable,
  submitReview,
  taskById,
  audit,
} from "./engine.ts";
import { knowledgeFor } from "./knowledge.ts";
import { ROLE_TITLES, vendorOf } from "./roles.ts";
import { assertNoSecrets } from "./safety.ts";
import { REVIEW_DIMENSIONS } from "./types.ts";
import type { AceState, Ctx, Rating, Review, RoleKey } from "./types.ts";

/**
 * The manual bridge, for when a provider has no API access. ACE writes a packet; a person (or the provider's own
 * GitHub tool) carries it over and brings the reply back. A reply can acknowledge, ask, deliver or review. It can
 * never approve, assign, authorize spend or lift the stop: those are not message types here.
 */
export const REPLY_TYPES = [
  "acknowledgment",
  "clarification_request",
  "response",
  "review",
] as const;
type ReplyType = (typeof REPLY_TYPES)[number];

export interface BridgeReply {
  taskId: string;
  role: RoleKey;
  type: ReplyType;
  body: string;
  verdict?: Review["verdict"];
  findings?: Review["findings"];
}

const awaiting = (
  s: AceState,
  taskId: string,
): { role: RoleKey; accepts: ReplyType[] } => {
  const t = taskById(s, taskId);
  if (t.status === "assigned")
    return {
      role: t.ownerRole,
      accepts: ["response", "acknowledgment", "clarification_request"],
    };
  if (t.status === "in_progress")
    return { role: t.ownerRole, accepts: ["response", "clarification_request"] };
  if (t.status === "revision_required")
    return { role: t.ownerRole, accepts: ["response"] };
  if (t.status === "under_review" && t.reviewerRole)
    return { role: t.reviewerRole, accepts: ["review"] };
  throw new Error("That task is not waiting for a reply.");
};

/** The packet for one task. It may end up in a public repository, so only public knowledge goes in. */
export function exportPacket(
  s: AceState,
  taskId: string,
): { name: string; markdown: string } {
  const t = taskById(s, taskId);
  const w = awaiting(s, taskId);
  const example = {
    taskId: t.id,
    role: w.role,
    type: w.accepts[0],
    body: "Your reply in plain words.",
    ...(w.accepts[0] === "review"
      ? {
          verdict: "approve | revise | reject",
          findings: Object.fromEntries(
            REVIEW_DIMENSIONS.map((d) => [
              d,
              { rating: "pass | concern | fail | not_assessed", note: "why" },
            ]),
          ),
        }
      : {}),
  };
  const lines = [
    `# ACE packet — ${t.title}`,
    "",
    `You are acting as **${ROLE_TITLES[w.role]}** (${vendorOf(s, w.role)}) for Herman Legacy Group. Keith Herman makes all final decisions. Nothing in this packet is permission to deploy, spend, buy or contact anyone.`,
    "",
    `- Task id: \`${t.id}\``,
    `- Division: ${t.division}`,
    `- Status: ${t.status}`,
    "",
    "## Authority",
    "Decide routine, low-risk engineering yourself and record what you decided. Material business, financial, security, destructive infrastructure and production-risk decisions go to Keith. Never work around a security control or a branch rule. Full policy: docs/ai-collaboration/DELEGATION_OF_AUTHORITY.md.",
    "",
    "## Brief",
    t.brief,
    "",
    ...(t.links.length
      ? [
          "## References",
          ...t.links.map(
            (l) => `- ${l.title}: ${l.uri}${l.commit ? ` @ ${l.commit}` : ""}`,
          ),
          "",
        ]
      : []),
    ...(w.accepts[0] === "review" && t.deliverable
      ? [
          "## Work to review",
          `Written by ${ROLE_TITLES[t.deliverable.by]} (${t.deliverable.vendor}), channel: ${t.deliverable.channel}.`,
          "",
          t.deliverable.body,
          "",
          "Assess every point. Do not mark anything passed that you did not check.",
          "",
        ]
      : []),
    ...knowledgeFor(s, "public").map((k) => `> ${k.title}: ${k.body}`),
    "",
    "## How to reply",
    `Answer with one fenced block tagged \`ace-reply\`. Allowed types now: ${w.accepts.join(", ")}.`,
    "",
    "```ace-reply",
    JSON.stringify(example, null, 2),
    "```",
    "",
  ];
  const markdown = lines.join("\n");
  assertNoSecrets(markdown);
  return { name: `${t.id}-${w.role}-${w.accepts[0]}.md`, markdown };
}

const RATINGS: readonly Rating[] = ["pass", "concern", "fail", "not_assessed"];

/** A review is only accepted whole: a verdict and a finding on every point. */
export function parseReview(j: unknown): Pick<Review, "verdict" | "findings"> {
  const r = (j ?? {}) as Partial<Review>;
  if (!["approve", "revise", "reject"].includes(r.verdict ?? ""))
    throw new Error("The review has no verdict.");
  const findings = {} as Review["findings"];
  for (const d of REVIEW_DIMENSIONS) {
    const x = r.findings?.[d];
    if (!x || !RATINGS.includes(x.rating) || typeof x.note !== "string")
      throw new Error(`The review does not address: ${d.replaceAll("_", " ")}.`);
    findings[d] = { rating: x.rating, note: x.note.slice(0, 1000) };
  }
  return { verdict: r.verdict!, findings };
}

export function parseReply(text: string): BridgeReply {
  const block = /```ace-reply\s*\n([\s\S]*?)\n```/.exec(text)?.[1];
  if (!block) throw new Error("No ace-reply block was found in that text.");
  let j: Partial<BridgeReply>;
  try {
    j = JSON.parse(block) as Partial<BridgeReply>;
  } catch {
    throw new Error("The ace-reply block is not readable. Ask for it again.");
  }
  const { taskId, role, type, body } = j;
  if (
    typeof taskId !== "string" ||
    typeof role !== "string" ||
    typeof body !== "string" ||
    !body.trim()
  )
    throw new Error("The reply is missing its task, role or text.");
  if (!REPLY_TYPES.includes(type as ReplyType))
    throw new Error("A reply can only acknowledge, ask, deliver or review.");
  if (body.length > 20_000) throw new Error("The reply is too long.");
  const out: BridgeReply = {
    taskId,
    role: role,
    type: type as ReplyType,
    body,
  };
  if (type === "review") Object.assign(out, parseReview(j));
  return out;
}

/** Bring a reply in. The same reply imported twice does nothing the second time. */
export function importReply(
  s: AceState,
  text: string,
  via: string,
  c: Ctx,
): "imported" | "duplicate" {
  const r = parseReply(text);
  const digest = createHash("sha256")
    .update(JSON.stringify(r))
    .digest("hex")
    .slice(0, 16);
  if (s.audit.some((a) => a.action === "bridge.imported" && a.detail === digest))
    return "duplicate";
  const w = awaiting(s, r.taskId);
  if (r.role !== w.role || !w.accepts.includes(r.type))
    throw new Error(
      `This task is waiting for ${ROLE_TITLES[w.role]} to send: ${w.accepts.join(" or ")}.`,
    );
  const sent = {
    channel: "github_bridge" as const,
    provenance: `${via}. Authorship cannot be verified by software.`,
  };
  if (r.type === "acknowledgment") acknowledge(s, r.taskId, r.body, sent, c);
  else if (r.type === "clarification_request")
    requestClarification(s, r.taskId, r.body, sent, c);
  else if (r.type === "response") {
    // Delivering work is also accepting it, so a first reply does not need two round trips.
    if (taskById(s, r.taskId).status === "assigned")
      acknowledge(s, r.taskId, "Accepted by delivering the work.", sent, c);
    submitDeliverable(s, r.taskId, { body: r.body }, sent, c);
  } else
    submitReview(s, r.taskId, { verdict: r.verdict!, findings: r.findings! }, sent, c);
  audit(s, c, { kind: "person", party: "ceo" }, "bridge.imported", r.taskId, digest);
  return "imported";
}
