/**
 * The follow-up controller: from the recorded loops, the mailbox labels and the open review patches, what is waiting,
 * on whom, for how long, and what claims to be finished but is not.
 *
 * It reads and suggests. It performs no work and wakes nobody: a Claude or ChatGPT run has to act on its list.
 */
import {
  advance,
  triedApproaches,
  type Loop,
  type LoopEvent,
  type Stage,
} from "./loop.ts";
import type { MailboxView, Portfolio } from "./portfolio.ts";

/** Waiting longer than this without a recorded step is overdue. */
export const OVERDUE_HOURS = 12;

/** Routes that have worked around a blocker in this project before. A suggestion, never an authorization. */
const FALLBACKS: readonly [RegExp, string][] = [
  [/push|branch/i, "Commit a review patch to the private mailbox's handoffs folder"],
  [/graphql|gh pr\b/i, "Use the GitHub REST API through gh api"],
  [/follow-?up|wake/i, "Open a new [TASK] issue: a new issue wakes Claude by itself"],
  [
    /proxy|network|\b40[357]\b/i,
    "Read the proxy notes, then use an installed client or an authorised connector",
  ],
  [/test|check|\bCI\b/i, "Run the failing check alone locally and read its full log"],
];

/** Routes not yet tried for this task. Empty means none is known, not that none exists. */
export function alternatives(loop: Loop): string[] {
  const last = loop.history.findLast((h) => h.kind === "blocked");
  if (!last) return [];
  const tried = triedApproaches(loop).map((a) => a.trim().toLowerCase());
  return FALLBACKS.filter(
    ([when, route]) =>
      when.test(`${last.note} ${last.approach}`) &&
      !tried.includes(route.toLowerCase()),
  ).map(([, route]) => route);
}

/** Adds one new event. Stricter than replay: a new owner gate must say which kind of decision it is. */
export function record(loop: Loop, e: LoopEvent): Loop {
  if (e.kind === "owner_needed" && !e.cause && !loop.history.some((h) => h.id === e.id))
    throw new Error(
      "owner_needed refused: give a cause (permission, security, spend or business). A technical problem is blocked.",
    );
  return advance(loop, e);
}

export interface FollowUp {
  project: string;
  task: string;
  stage: Stage;
  with: string;
  next: string;
  /** Since the last recorded step. Absent when there has been none. */
  hours?: number;
  overdue: boolean;
  evidence?: string;
  tried: string[];
  alternatives: string[];
}

const hoursSince = (at: string, now: Date) =>
  Math.floor((now.getTime() - Date.parse(at)) / 3_600_000);

/** Every loop that is not complete: exceptions first, then the longest waiting. */
export function followUps(data: Portfolio, now: Date): FollowUp[] {
  return data.projects
    .flatMap((p) =>
      p.tasks.flatMap(({ title, loop }): FollowUp[] => {
        if (!loop || loop.stage === "complete") return [];
        const last = loop.history.at(-1);
        const hours = last ? hoursSince(last.at, now) : undefined;
        const evidence = loop.history.findLast((h) => h.evidence)?.evidence;
        return [
          {
            project: p.name,
            task: title,
            stage: loop.stage,
            with: loop.owner,
            next: loop.nextAction,
            ...(hours === undefined ? {} : { hours }),
            // Never started is overdue too: nothing would otherwise bring it back.
            overdue:
              loop.stage !== "owner_gate" && (hours ?? Infinity) >= OVERDUE_HOURS,
            ...(evidence ? { evidence } : {}),
            tried: triedApproaches(loop),
            alternatives: alternatives(loop),
          },
        ];
      }),
    )
    .sort(
      (a, b) =>
        Number(b.stage === "exception") - Number(a.stage === "exception") ||
        (b.hours ?? Infinity) - (a.hours ?? Infinity),
    );
}

/** An assignment marked done in the mailbox while the work it belongs to is still open. */
export function falseCompletions(
  data: Portfolio,
  issues: MailboxView["issues"],
): string[] {
  const done = new Set(issues.filter((i) => i.status === "done").map((i) => i.number));
  return data.projects.flatMap((p) =>
    p.tasks.flatMap((t) =>
      t.issue && done.has(t.issue) && t.loop && t.loop.stage !== "complete"
        ? [
            `#${t.issue} is marked done, but "${t.title}" is ${t.loop.stage.replaceAll("_", " ")}`,
          ]
        : [],
    ),
  );
}

/** Open review patches in the mailbox, oldest first. Each is work that has not reached a product branch. */
export function pendingPatches(
  pulls: readonly { number: number; title: string; created_at: string }[],
  now: Date,
): { number: number; title: string; hours: number }[] {
  return pulls
    .filter((p) => /patch/i.test(p.title))
    .map((p) => ({
      number: p.number,
      title: p.title,
      hours: hoursSince(p.created_at, now),
    }))
    .sort((a, b) => b.hours - a.hours);
}
