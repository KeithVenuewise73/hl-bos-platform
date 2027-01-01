/**
 * The interim ChatGPT to Claude channel: GitHub issues in a PRIVATE repository.
 *
 * One issue is one assignment, a later comment starting with FOLLOW-UP is another, and Claude's replies are comments
 * on the same issue. A receipt added by git push stops anything running twice. Nothing here
 * carries out work: it says what is waiting and whether it may start.
 *
 * ChatGPT may post under Keith's own GitHub login, so nothing read from this channel is ever his approval.
 */
import { createHash } from "node:crypto";

import { assertNoSecrets, sensitiveIn } from "./safety.ts";

/** What an assignment may ask for. Narrower than ACE's delegated list: this channel cannot deploy or merge. */
export const MAILBOX_ACTIONS = [
  "research",
  "analysis",
  "planning",
  "drafting",
  "review",
  "testing",
  "code_on_branch",
] as const;

export const RESULT_STATUSES = ["done", "needs_owner", "rejected", "failed"] as const;
export type ResultStatus = (typeof RESULT_STATUSES)[number];

export interface Post {
  number: number;
  /** Absent for the issue itself. */
  commentId?: number;
  author: string;
  title?: string;
  body: string;
}

export interface Receipt {
  key: string;
  hash: string;
  status: "claimed" | ResultStatus;
  claimedAt: string;
  finishedAt?: string;
}

/** Where receipts live. `create` must refuse a key that already has one, even when two runs call it at once. */
export interface ReceiptStore {
  list(): Promise<Receipt[]>;
  create(receipt: Receipt): Promise<boolean>;
  update(receipt: Receipt): Promise<void>;
}

export interface Assignment extends Post {
  key: string;
  hash: string;
  action?: string;
  /** False means: acknowledge, ask Keith, do not start. */
  mayStart: boolean;
}

export interface Inbox {
  /** Never claimed. */
  new: Assignment[];
  /** Claimed and unfinished: an earlier run was interrupted, or another is still working. */
  unfinished: Assignment[];
  /** Edited after it was claimed. Never run again; a FOLLOW-UP is needed. */
  changed: Assignment[];
  /** Looked like an assignment, but the author is not on the list. */
  ignored: Post[];
}

const MARK = "<!-- hlg-bridge:claude";

const EVIDENCE = /https:\/\/github\.com\/[^\s)]+\/(pull|commit|blob|tree)\/[^\s)]+/;

/** After this long, unfinished work may be picked up by another run. */
const STALE_CLAIM_MS = 60 * 60 * 1000;

/** After this long, a run that set out to publish a result is taken to have died. */
const ABANDONED_MS = 10 * 60 * 1000;

export const keyOf = (p: Post): string =>
  p.commentId ? `issue-${p.number}-comment-${p.commentId}` : `issue-${p.number}`;

export const hashOf = (p: Post): string =>
  createHash("sha256")
    .update(`${p.title ?? ""}\n${p.body.replaceAll("\r\n", "\n").trim()}`)
    .digest("hex");

// ChatGPT writes the marker both as FOLLOW-UP and as [FOLLOW-UP].
const FOLLOW_UP = /^\s*(?:\[FOLLOW-UP\]|FOLLOW-UP\b)/i;

export const isAssignment = (p: Post): boolean =>
  !p.body.includes(MARK) &&
  (p.commentId ? FOLLOW_UP.test(p.body) : /^\s*\[TASK\]/i.test(p.title ?? ""));

/** The `Action:` line. Two different ones are treated as none. */
export function actionIn(body: string): string | undefined {
  const found = new Set(
    [
      ...body.matchAll(
        /^[ \t]*(?:\[?FOLLOW-UP\]?[ \t:—-]*)?\**Action\**[ \t]*:[ \t]*\**[ \t]*([A-Za-z_]+)/gim,
      ),
    ].map((m) => m[1]!.toLowerCase()),
  );
  return found.size === 1 ? [...found][0] : undefined;
}

const allowed = `one line "Action: <one of ${MAILBOX_ACTIONS.join(", ")}>"`;

/** What stops a draft assignment being started, so a sender can check it before sending. Empty means it may start. */
export function assignmentProblems(p: Omit<Post, "number" | "author">): string[] {
  const problems: string[] = [];
  if (p.commentId === undefined) {
    if (!/^\s*\[TASK\]/i.test(p.title ?? ""))
      problems.push("the title must start with [TASK]");
  } else if (!FOLLOW_UP.test(p.body))
    problems.push("a follow-up comment must start with FOLLOW-UP");
  const action = actionIn(p.body);
  if (!action) problems.push(`it needs exactly ${allowed}`);
  else if (!(MAILBOX_ACTIONS as readonly string[]).includes(action))
    problems.push(
      `"${action}" is not an action this channel can start; use ${allowed}`,
    );
  const secret = sensitiveIn(p.body);
  if (secret) problems.push(`it appears to contain ${secret}`);
  return problems;
}

export function readInbox(
  posts: readonly Post[],
  receipts: readonly Receipt[],
  authors: readonly string[],
): Inbox {
  const inbox: Inbox = { new: [], unfinished: [], changed: [], ignored: [] };
  const byKey = new Map(receipts.map((r) => [r.key, r]));
  const senders = new Set(authors.map((a) => a.toLowerCase()));
  for (const p of posts.filter(isAssignment)) {
    if (!senders.has(p.author.toLowerCase())) {
      inbox.ignored.push(p);
      continue;
    }
    const action = actionIn(p.body);
    const a: Assignment = {
      ...p,
      key: keyOf(p),
      hash: hashOf(p),
      ...(action ? { action } : {}),
      mayStart: (MAILBOX_ACTIONS as readonly string[]).includes(action ?? ""),
    };
    const receipt = byKey.get(a.key);
    if (!receipt) inbox.new.push(a);
    else if (receipt.hash !== a.hash) inbox.changed.push(a);
    else if (receipt.status === "claimed") inbox.unfinished.push(a);
  }
  return inbox;
}

export function reply(
  key: string,
  status: "acknowledged" | ResultStatus,
  text: string,
) {
  assertNoSecrets(text);
  return `${MARK} key=${key} status=${status} -->\n**Claude: ${status.replace("_", " ")}** (${key})\n\n${text.trim()}\n`;
}

/** Calls GitHub's REST API. Throws an Error carrying `status` when GitHub refuses. */
export type GitHub = (method: string, path: string, body?: unknown) => Promise<unknown>;

interface Raw {
  number: number;
  id: number;
  title: string;
  body: string | null;
  user: { login: string };
  pull_request?: unknown;
}

export class Mailbox {
  private readonly gh: GitHub;
  private readonly repo: string;
  private readonly authors: readonly string[];
  private readonly receipts: ReceiptStore;
  private readonly now: () => Date;

  constructor(
    gh: GitHub,
    repo: string,
    authors: readonly string[],
    receipts: ReceiptStore,
    now: () => Date = () => new Date(),
  ) {
    this.gh = gh;
    this.repo = repo;
    this.authors = authors;
    this.receipts = receipts;
    this.now = now;
  }

  private async all(path: string): Promise<Raw[]> {
    const out: Raw[] = [];
    const join = path.includes("?") ? "&" : "?";
    for (let page = 1; ; page++) {
      const rows = (await this.gh(
        "GET",
        `repos/${this.repo}/${path}${join}per_page=100&page=${page}`,
      )) as Raw[];
      out.push(...rows);
      if (rows.length < 100) return out;
    }
  }

  /** Confidential messages must never land in a public repository. */
  async assertPrivate(): Promise<void> {
    const r = (await this.gh("GET", `repos/${this.repo}`)) as { private?: boolean };
    if (r.private !== true)
      throw new Error(`Refused: ${this.repo} is not a private repository.`);
  }

  private comment(number: number, body: string) {
    return this.gh("POST", `repos/${this.repo}/issues/${number}/comments`, { body });
  }

  private label(number: number, status: string) {
    return this.gh("PUT", `repos/${this.repo}/issues/${number}/labels`, {
      labels: [`status:${status.replace("_", "-")}`],
    });
  }

  async scan(): Promise<Inbox> {
    await this.assertPrivate();
    const posts: Post[] = [];
    for (const i of await this.all("issues?state=open")) {
      if (i.pull_request) continue;
      posts.push({
        number: i.number,
        author: i.user.login,
        title: i.title,
        body: i.body ?? "",
      });
      for (const c of await this.all(`issues/${i.number}/comments`))
        posts.push({
          number: i.number,
          commentId: c.id,
          author: c.user.login,
          body: c.body ?? "",
        });
    }
    const receipts = await this.receipts.list();
    const inbox = readInbox(posts, receipts, this.authors);
    // A fresh claim belongs to a run that is probably still working. Only an old one is offered for resuming.
    inbox.unfinished = inbox.unfinished.filter((a) =>
      receipts
        .filter((r) => r.key === a.key || r.key.startsWith(`${a.key}.reclaim-`))
        .every((r) => this.now().getTime() - Date.parse(r.claimedAt) >= STALE_CLAIM_MS),
    );
    return inbox;
  }

  /**
   * Takes an assignment and acknowledges it. A claim left unfinished for an hour can be taken over the same way. False
   * if another run has it.
   */
  async claim(a: Assignment): Promise<boolean> {
    await this.assertPrivate();
    const taken = await this.receipts.create({
      key: a.key,
      hash: a.hash,
      status: "claimed",
      claimedAt: this.now().toISOString(),
    });
    if (!taken) {
      const all = await this.receipts.list();
      const held = all.find((r) => r.key === a.key);
      if (held?.status !== "claimed" || held.hash !== a.hash) return false;
      return this.lock(held, all, "reclaim", STALE_CLAIM_MS);
    }
    // A missing or doubled Action line is the sender's to fix. Asking for something else may be Keith's decision.
    const label = a.mayStart ? "acknowledged" : a.action ? "needs_owner" : "rejected";
    await this.comment(
      a.number,
      reply(
        a.key,
        "acknowledged",
        a.mayStart
          ? `Received. Action: ${a.action}.`
          : a.action
            ? `Received, not started: "${a.action}" is not an action this channel can start.`
            : `Received, not started: a format problem, not a decision for Keith. Send a FOLLOW-UP with ${allowed}.`,
      ),
    );
    await this.label(a.number, label);
    return true;
  }

  /**
   * An exclusive turn at something already claimed. The lock is a receipt too, numbered so that an abandoned one can
   * be taken over without two runs both taking it.
   */
  private async lock(
    receipt: Receipt,
    all: readonly Receipt[],
    purpose: "publish" | "reclaim",
    staleMs: number,
  ): Promise<boolean> {
    const prefix = `${receipt.key}.${purpose}-`;
    const held = all.filter((r) => r.key.startsWith(prefix));
    // Publishing starts free. A claim is itself the first hold on the work.
    const holds = purpose === "reclaim" ? [receipt, ...held] : held;
    const now = this.now();
    if (holds.some((r) => now.getTime() - Date.parse(r.claimedAt) < staleMs))
      return false;
    return this.receipts.create({
      key: `${prefix}${held.length + 1}`,
      hash: receipt.hash,
      status: "claimed",
      claimedAt: now.toISOString(),
    });
  }

  private async isBuildWork(key: string): Promise<boolean> {
    const [, number, comment] = /^issue-(\d+)(?:-comment-(\d+))?$/.exec(key)!;
    const path = comment ? `issues/comments/${comment}` : `issues/${number}`;
    const post = (await this.gh("GET", `repos/${this.repo}/${path}`)) as Raw;
    const action = actionIn(post.body ?? "");
    return action === "code_on_branch" || action === "testing";
  }

  /**
   * Posts the result once. False if it is already finished, or another run is publishing it.
   */
  async finish(key: string, status: ResultStatus, text: string): Promise<boolean> {
    await this.assertPrivate();
    const body = reply(key, status, text);
    const all = await this.receipts.list();
    const receipt = all.find((r) => r.key === key);
    if (!receipt) throw new Error(`Nothing has claimed ${key}.`);
    if (receipt.status !== "claimed") return false;
    if (status === "done" && !EVIDENCE.test(text) && (await this.isBuildWork(key)))
      throw new Error(
        `Not posted: ${key} is code or testing work, so "done" needs a GitHub link to a pull request, commit or file.`,
      );
    if (!(await this.lock(receipt, all, "publish", ABANDONED_MS))) return false;
    const number = Number(/^issue-(\d+)/.exec(key)![1]);
    // A run can stop between posting and recording. Keep the result it posted.
    const earlier = (await this.all(`issues/${number}/comments`))
      .map((c) =>
        RESULT_STATUSES.find((r) =>
          (c.body ?? "").startsWith(`${MARK} key=${key} status=${r} `),
        ),
      )
      .find((r) => r !== undefined);
    if (!earlier) await this.comment(number, body);
    const final = earlier ?? status;
    await this.label(number, final);
    await this.receipts.update({
      ...receipt,
      status: final,
      finishedAt: this.now().toISOString(),
    });
    return true;
  }
}
