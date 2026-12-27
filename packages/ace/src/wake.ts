/**
 * Wakes Claude when a mailbox assignment arrives, by firing a Claude Code routine. Run from a GitHub Actions workflow
 * in the private mailbox repository (docs/ai-collaboration/relay/bridge-wake.yml).
 *
 * It decides only whether to ring the bell. The woken session reads the mailbox itself, so nothing written in an issue
 * is passed to the routine, one wake-up covers everything waiting, and a lost one is picked up by the hourly check.
 */
import { isAssignment } from "./mailbox.ts";
import type { Post } from "./mailbox.ts";

export const MAX_WAKES_PER_HOUR = 6;

interface Author {
  user: { login: string };
  body: string | null;
}

/** The parts of GitHub's `issues` and `issue_comment` event payloads that matter here. */
export interface MailboxEvent {
  action: string;
  issue: Author & { number: number; title: string; pull_request?: unknown };
  comment?: Author & { id: number };
}

export function wakes(event: MailboxEvent, authors: readonly string[]): boolean {
  const { issue, comment } = event;
  if (issue.pull_request) return false;
  if (event.action !== (comment ? "created" : "opened")) return false;
  const from = comment ?? issue;
  const post: Post = {
    number: issue.number,
    author: from.user.login,
    body: from.body ?? "",
    ...(comment ? { commentId: comment.id } : { title: issue.title }),
  };
  return (
    authors.some((a) => a.toLowerCase() === post.author.toLowerCase()) &&
    isAssignment(post)
  );
}

export interface Routine {
  url: string;
  token: string;
}

export async function wake(
  event: MailboxEvent,
  authors: readonly string[],
  recentWakes: number,
  routine: Routine,
  send: typeof fetch = fetch,
): Promise<"ignored" | "capped" | "woken"> {
  if (!wakes(event, authors)) return "ignored";
  if (recentWakes >= MAX_WAKES_PER_HOUR) return "capped";
  const res = await send(routine.url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${routine.token}`,
      "anthropic-beta": "experimental-cc-routine-2026-04-01",
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      text: `Something is waiting in mailbox issue ${event.issue.number}.`,
    }),
  });
  // The status only: a response body or header could echo the token into the log.
  if (!res.ok) throw new Error(`The routine did not start (HTTP ${res.status}).`);
  return "woken";
}
