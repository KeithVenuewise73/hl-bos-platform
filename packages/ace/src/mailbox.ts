/**
 * The interim ChatGPT to Claude channel: GitHub issues in a PRIVATE repository.
 *
 * One issue is one assignment, a later comment starting with FOLLOW-UP is another, and Claude's replies are comments
 * on the same issue. A receipt file, which GitHub will only create once, stops anything running twice. Nothing here
 * carries out work: it says what is waiting and whether it may start.
 *
 * ChatGPT may post under Keith's own GitHub login, so nothing read from this channel is ever his approval.
 */
import { createHash } from "node:crypto";

import { assertNoSecrets } from "./safety.ts";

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

export const keyOf = (p: Post): string =>
  p.commentId ? `issue-${p.number}-comment-${p.commentId}` : `issue-${p.number}`;

export const hashOf = (p: Post): string =>
  createHash("sha256")
    .update(`${p.title ?? ""}\n${p.body.replaceAll("\r\n", "\n").trim()}`)
    .digest("hex");

const isAssignment = (p: Post): boolean =>
  !p.body.includes(MARK) &&
  (p.commentId ? /^\s*FOLLOW-UP\b/i.test(p.body) : /^\s*\[TASK\]/i.test(p.title ?? ""));

/** The `Action:` line. Two different ones are treated as none. */
export function actionIn(body: string): string | undefined {
  const found = new Set(
    [...body.matchAll(/^[ \t]*\**Action\**[ \t]*:[ \t]*\**[ \t]*([A-Za-z_]+)/gim)].map(
      (m) => m[1]!.toLowerCase(),
    ),
  );
  return found.size === 1 ? [...found][0] : undefined;
}

export function readInbox(
  posts: readonly Post[],
  receipts: readonly Receipt[],
  authors: readonly string[],
): Inbox {
  const inbox: Inbox = { new: [], unfinished: [], changed: [], ignored: [] };
  const byKey = new Map(receipts.map((r) => [r.key, r]));
  const allowed = new Set(authors.map((a) => a.toLowerCase()));
  for (const p of posts.filter(isAssignment)) {
    if (!allowed.has(p.author.toLowerCase())) {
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

const statusOf = (e: unknown): number | undefined => (e as { status?: number }).status;

export class Mailbox {
  private readonly gh: GitHub;
  private readonly repo: string;
  private readonly authors: readonly string[];
  private readonly now: () => Date;

  constructor(
    gh: GitHub,
    repo: string,
    authors: readonly string[],
    now: () => Date = () => new Date(),
  ) {
    this.gh = gh;
    this.repo = repo;
    this.authors = authors;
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

  private async file(
    key: string,
  ): Promise<{ receipt: Receipt; sha: string } | undefined> {
    try {
      const f = (await this.gh(
        "GET",
        `repos/${this.repo}/contents/receipts/${key}.json`,
      )) as { content: string; sha: string };
      return {
        receipt: JSON.parse(
          Buffer.from(f.content, "base64").toString("utf8"),
        ) as Receipt,
        sha: f.sha,
      };
    } catch (e) {
      if (statusOf(e) === 404) return undefined;
      throw e;
    }
  }

  private put(receipt: Receipt, sha?: string) {
    return this.gh("PUT", `repos/${this.repo}/contents/receipts/${receipt.key}.json`, {
      message: `${receipt.key}: ${receipt.status}`,
      content: Buffer.from(`${JSON.stringify(receipt, null, 2)}\n`).toString("base64"),
      ...(sha ? { sha } : {}),
    });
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
    const receipts: Receipt[] = [];
    for (const p of posts.filter(isAssignment)) {
      const f = await this.file(keyOf(p));
      if (f) receipts.push(f.receipt);
    }
    return readInbox(posts, receipts, this.authors);
  }

  /** Takes an assignment and acknowledges it. False if someone already has it. */
  async claim(a: Assignment): Promise<boolean> {
    await this.assertPrivate();
    try {
      await this.put({
        key: a.key,
        hash: a.hash,
        status: "claimed",
        claimedAt: this.now().toISOString(),
      });
    } catch (e) {
      if (statusOf(e) === 422 || statusOf(e) === 409) return false;
      throw e;
    }
    await this.comment(
      a.number,
      reply(
        a.key,
        "acknowledged",
        a.mayStart
          ? `Received. Action: ${a.action}.`
          : "Received, not started: this needs Keith, or it has no single allowed Action line.",
      ),
    );
    await this.label(a.number, a.mayStart ? "acknowledged" : "needs_owner");
    return true;
  }

  /** Posts the result once. Calling it again for a finished assignment does nothing. */
  async finish(key: string, status: ResultStatus, text: string): Promise<boolean> {
    await this.assertPrivate();
    const f = await this.file(key);
    if (!f) throw new Error(`Nothing has claimed ${key}.`);
    if (f.receipt.status !== "claimed") return false;
    const number = Number(/^issue-(\d+)/.exec(key)![1]);
    const body = reply(key, status, text);
    // A run can stop between posting and recording. Do not post the result twice.
    const posted = (await this.all(`issues/${number}/comments`)).some((c) =>
      (c.body ?? "").startsWith(`${MARK} key=${key} status=${status} `),
    );
    if (!posted) await this.comment(number, body);
    await this.label(number, status);
    await this.put(
      { ...f.receipt, status, finishedAt: this.now().toISOString() },
      f.sha,
    );
    return true;
  }
}
