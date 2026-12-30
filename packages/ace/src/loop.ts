/**
 * The execution loop of one task: where it is, who has it, what happens next and what proves it.
 *
 * Stored beside the task in portfolio.json, so a new session carries on from the record. It is a record, not an
 * authorization: nothing here performs work, and an owner gate clears only against evidence that the decision happened.
 */
export const STAGES = [
  "assigned",
  "implementing",
  "in_review",
  "correcting",
  "approved_for_release",
  "awaiting_acceptance",
  "complete",
  "owner_gate",
  "exception",
] as const;
export type Stage = (typeof STAGES)[number];

export const EVENT_KINDS = [
  "start",
  "submit",
  "test_failed",
  "review_passed",
  "review_failed",
  "released",
  "accept",
  "owner_needed",
  "owner_cleared",
  "retry",
] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

/** Failed tests or reviews before a task stops and is put in the exception queue. */
export const MAX_FAILURES = 3;

export interface LoopEvent {
  /** Unique within the task. Delivering it again changes nothing. */
  id: string;
  kind: EventKind;
  by: string;
  /** ISO time, UTC. */
  at: string;
  /** What happened; for owner_needed, the decision wanted and what waits on it. */
  note: string;
  evidence?: string;
}

export interface Loop {
  stage: Stage;
  implementer: string;
  reviewer: string;
  owner: string;
  failures: number;
  nextAction: string;
  /** The stage to return to from an owner gate or the exception queue. */
  resume?: Stage;
  /** Every accepted event, oldest first: the last is the last action, the ids prevent repeats. */
  history: (LoopEvent & { to: Stage })[];
}

export const newLoop = (implementer: string, reviewer: string): Loop => {
  if (!implementer || !reviewer || implementer === reviewer)
    throw new Error("A task needs an implementer and a different reviewer.");
  return {
    stage: "assigned",
    implementer,
    reviewer,
    owner: implementer,
    failures: 0,
    nextAction: "Start the work",
    history: [],
  };
};

const FROM: Record<EventKind, readonly Stage[]> = {
  start: ["assigned"],
  submit: ["implementing", "correcting"],
  test_failed: ["implementing", "correcting"],
  review_passed: ["in_review"],
  review_failed: ["in_review"],
  released: ["approved_for_release"],
  accept: ["awaiting_acceptance"],
  owner_needed: [
    "assigned",
    "implementing",
    "in_review",
    "correcting",
    "approved_for_release",
    "awaiting_acceptance",
  ],
  owner_cleared: ["owner_gate"],
  retry: ["exception"],
};

const NEEDS_EVIDENCE: readonly EventKind[] = [
  "submit",
  "review_passed",
  "review_failed",
  "released",
  "accept",
  "owner_cleared",
  "retry",
];

const NEXT: Record<Stage, string> = {
  assigned: "Start the work",
  implementing: "Implement, test and submit for review",
  in_review: "Independent review",
  correcting: "Fix the findings, test and submit again",
  approved_for_release: "Release when authorized",
  awaiting_acceptance: "Check the live result",
  complete: "Nothing",
  owner_gate: "Owner decision",
  exception: "Find the cause, then retry with evidence of a changed approach",
};

/** The one way a task moves. A repeated event is ignored; an impossible one is refused. */
export function advance(loop: Loop, e: LoopEvent): Loop {
  if (loop.history.some((h) => h.id === e.id)) return loop;
  const no = (why: string) => {
    throw new Error(`${e.kind} refused: ${why}`);
  };
  if (!e.id || !e.by || !e.note || Number.isNaN(Date.parse(e.at)))
    no("it needs an id, who, when and what");
  if (!FROM[e.kind]?.includes(loop.stage)) no(`the task is ${loop.stage}`);
  if (NEEDS_EVIDENCE.includes(e.kind) && !e.evidence) no("it needs evidence");
  if (["review_passed", "review_failed", "accept"].includes(e.kind)) {
    if (e.by === loop.implementer) no("the implementer cannot review their own work");
  }

  const next: Loop = { ...loop };
  delete next.resume;
  let to: Stage;
  switch (e.kind) {
    case "start":
      to = "implementing";
      break;
    case "submit":
      to = "in_review";
      break;
    case "test_failed":
    case "review_failed":
      next.failures++;
      to = next.failures >= MAX_FAILURES ? "exception" : "correcting";
      if (to === "exception") next.resume = "correcting";
      break;
    case "review_passed":
      to = "approved_for_release";
      break;
    case "released":
      to = "awaiting_acceptance";
      break;
    case "accept":
      to = "complete";
      break;
    case "owner_needed":
      to = "owner_gate";
      next.resume = loop.stage;
      break;
    case "owner_cleared":
      to = loop.resume!;
      break;
    case "retry":
      to = loop.resume!;
      next.failures = 0;
      break;
  }
  next.stage = to;
  next.owner =
    to === "owner_gate"
      ? "owner"
      : to === "in_review" || to === "awaiting_acceptance"
        ? loop.reviewer
        : loop.implementer;
  next.nextAction = to === "owner_gate" ? e.note : NEXT[to];
  next.history = [...loop.history, { ...e, to }];
  return next;
}

/** Rebuilding from the events must give the stored state, or the record was altered by hand. */
export function problemsIn(loop: Loop): string | undefined {
  try {
    const replayed = loop.history.reduce(
      (l, e) => {
        const { to, ...event } = e;
        const after = advance(l, event);
        if (after === l || after.stage !== to) throw new Error("history");
        return after;
      },
      newLoop(loop.implementer, loop.reviewer),
    );
    return replayed.stage === loop.stage &&
      replayed.failures === loop.failures &&
      replayed.owner === loop.owner
      ? undefined
      : "the stored state does not follow from its history";
  } catch {
    return "the history is not a possible sequence of events";
  }
}
