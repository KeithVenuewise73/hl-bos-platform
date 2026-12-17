/**
 * Gmail / Google Workspace preparation (H10). This adapter can do exactly two things: put an approved message into the
 * owner's Drafts folder, and list replies to threads it knows about. It has NO send method, by design: the owner reads
 * each draft in Gmail and presses Send himself. Nothing here has been run against a real mailbox: it is tested only
 * with an injected fetch, and needs an OAuth grant from the mailbox owner that has not been given.
 *
 * Scopes it would need, and why:
 *   gmail.compose   create drafts (also allows sending; this code never calls send)
 *   gmail.readonly  detect replies (reads message headers, not bodies, in this implementation)
 * A narrower alternative is gmail.metadata for replies, but it cannot search, so reply detection works from known
 * thread ids only.
 */

export interface OutgoingMessage {
  to: string;
  from: string;
  subject: string;
  body: string;
}

export interface ReplyNotice {
  threadId: string;
  messageId: string;
  from: string;
  subject: string;
  at: string;
}

export interface MailGateway {
  /** Create a draft in the owner's mailbox. Returns the draft id and thread id. */
  createDraft(m: OutgoingMessage): Promise<{ draftId: string; threadId: string }>;
  /** Messages in the given threads that were not sent by the owner. */
  findReplies(threadIds: string[], ownerEmail: string): Promise<ReplyNotice[]>;
}

const b64url = (s: string) =>
  Buffer.from(s, "utf8")
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const header = (v: string) => v.replace(/[\r\n]+/g, " ").slice(0, 300);

export function toRfc822(m: OutgoingMessage): string {
  if (
    !/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(m.to) ||
    !/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(m.from)
  )
    throw new Error("Invalid email address.");
  return [
    `From: ${header(m.from)}`,
    `To: ${header(m.to)}`,
    `Subject: =?UTF-8?B?${Buffer.from(header(m.subject), "utf8").toString("base64")}?=`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "",
    m.body.replace(/\r?\n/g, "\r\n"),
  ].join("\r\n");
}

export class GmailRestGateway implements MailGateway {
  constructor(
    private readonly accessToken: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  private async call(path: string, init?: RequestInit) {
    const res = await this.fetchFn(
      `https://gmail.googleapis.com/gmail/v1/users/me/${path}`,
      {
        ...init,
        headers: {
          authorization: `Bearer ${this.accessToken}`,
          "content-type": "application/json",
        },
      },
    );
    if (!res.ok) throw new Error(`Gmail answered ${res.status}`);
    return (await res.json()) as Record<string, unknown>;
  }

  async createDraft(m: OutgoingMessage) {
    const j = (await this.call("drafts", {
      method: "POST",
      body: JSON.stringify({ message: { raw: b64url(toRfc822(m)) } }),
    })) as {
      id?: string;
      message?: { threadId?: string };
    };
    if (!j.id || !j.message?.threadId)
      throw new Error("Gmail did not return a draft id.");
    return { draftId: j.id, threadId: j.message.threadId };
  }

  async findReplies(threadIds: string[], ownerEmail: string) {
    const out: ReplyNotice[] = [];
    for (const id of threadIds.slice(0, 50)) {
      const t = (await this.call(
        `threads/${encodeURIComponent(id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
      )) as {
        messages?: {
          id: string;
          internalDate?: string;
          payload?: { headers?: { name: string; value: string }[] };
        }[];
      };
      for (const m of t.messages ?? []) {
        const h = (n: string) =>
          m.payload?.headers?.find((x) => x.name.toLowerCase() === n)?.value ?? "";
        if (h("from").toLowerCase().includes(ownerEmail.toLowerCase())) continue;
        out.push({
          threadId: id,
          messageId: m.id,
          from: h("from"),
          subject: h("subject"),
          at: m.internalDate ? new Date(Number(m.internalDate)).toISOString() : "",
        });
      }
    }
    return out;
  }
}

/** The gateway used until a mailbox grant exists. It refuses clearly instead of pretending. */
export class NoMailbox implements MailGateway {
  createDraft(): Promise<never> {
    return Promise.reject(
      new Error("No mailbox is connected. Gmail access has not been granted."),
    );
  }
  findReplies(): Promise<never> {
    return Promise.reject(
      new Error("No mailbox is connected. Gmail access has not been granted."),
    );
  }
}
