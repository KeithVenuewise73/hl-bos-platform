/**
 * The execution loop of one task: where it is, who has it, what happens next and what proves it.
 *
 * Stored beside the task in portfolio.json, so a new session carries on from the record. It is a record, not an
 * authorization: nothing here performs work. Every `by` and `evidence` is a string the writer supplied. The roles are
 * checked for consistency, not authenticated, so a cleared owner gate means a decision was reported, never proven.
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
  "blocked",
] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

/** Failed tests or reviews before a task stops and is put in the exception queue. */
export const MAX_FAILURES = 3;

/** Different approaches to one technical blocker before the task goes to the exception queue. */
export const MAX_ATTEMPTS = 3;

/** The only reasons to wait for the owner. A technical blocker is `blocked`, and is engineering's to solve. */
export const OWNER_CAUSES = ["permission", "security", "spend", "business"] as const;
export type OwnerCause = (typeof OWNER_CAUSES)[number];

export interface LoopEvent {
  /** Unique within the task. The same event again changes nothing; a different one under the same id is refused. */
  id: string;
  kind: EventKind;
  /** Self-reported. */
  by: string;
  /** ISO time, UTC. Never earlier than the event before it. */
  at: string;
  /** What happened; for owner_needed, the decision wanted and what waits on it. */
  note: string;
  evidence?: string;
  /** For blocked only: the route that was tried and failed. */
  approach?: string;
  /** For owner_needed only. */
  cause?: OwnerCause;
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
  blocked: [
    "assigned",
    "implementing",
    "in_review",
    "correcting",
    "approved_for_release",
    "awaiting_acceptance",
  ],
};

const NEEDS_EVIDENCE: readonly EventKind[] = [
  "submit",
  "review_passed",
  "review_failed",
  "released",
  "accept",
  "owner_cleared",
  "retry",
  "blocked",
];

/** Who may record each step. Kinds not listed only hold or unblock a task, so anyone may record them. */
const ROLE: Partial<Record<EventKind, "implementer" | "reviewer">> = {
  start: "implementer",
  submit: "implementer",
  test_failed: "implementer",
  review_passed: "reviewer",
  review_failed: "reviewer",
  accept: "reviewer",
};

const FIELDS = [
  "id",
  "kind",
  "by",
  "at",
  "note",
  "evidence",
  "approach",
  "cause",
] as const;
const UTC = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?Z$/;

/** Steps that move the work on. Approaches tried before one of these no longer count against the task. */
const PROGRESS: readonly EventKind[] = [
  "start",
  "submit",
  "review_passed",
  "review_failed",
  "released",
];

const same = (approach: string) => approach.replace(/\s+/g, " ").trim().toLowerCase();

/** Approaches that have failed since the work last moved. A retry does not clear them. */
export function triedApproaches(loop: Loop): string[] {
  const from = loop.history.findLastIndex((h) => PROGRESS.includes(h.kind));
  return loop.history
    .slice(from + 1)
    .filter((h) => h.kind === "blocked")
    .map((h) => h.approach!);
}

/** Owner gates this task has passed. Each one is a report: it authorizes nothing and nothing here can verify it. */
export const reportedOwnerDecisions = (loop: Loop): LoopEvent[] =>
  loop.history.filter((h) => h.kind === "owner_cleared");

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

/** The one way a task moves. The same event again is ignored; an impossible or conflicting one is refused. */
export function advance(loop: Loop, e: LoopEvent): Loop {
  const no = (why: string) => {
    throw new Error(`${e.kind} refused: ${why}`);
  };
  const before = loop.history.find((h) => h.id === e.id);
  if (before) {
    if (FIELDS.some((k) => before[k] !== e[k]))
      no(`id ${e.id} is already another event`);
    return loop;
  }
  // A field this record does not know, such as a claim to be authenticated, would be stored as if it meant something.
  const unknown = Object.keys(e).find(
    (k) => !(FIELDS as readonly string[]).includes(k),
  );
  if (unknown) no(`unknown field "${unknown}"`);
  if (!e.id || !e.by || !e.note || !UTC.test(e.at) || Number.isNaN(Date.parse(e.at)))
    no("it needs an id, who, a UTC time and what");
  const last = loop.history.at(-1);
  if (last && Date.parse(e.at) < Date.parse(last.at))
    no("it is earlier than the event before it");
  if (!FROM[e.kind]?.includes(loop.stage)) no(`the task is ${loop.stage}`);
  if (NEEDS_EVIDENCE.includes(e.kind) && !e.evidence) no("it needs evidence");
  if (e.approach !== undefined && e.kind !== "blocked")
    no("only a blocker names an approach");
  if (e.cause !== undefined) {
    if (e.kind !== "owner_needed") no("only an owner gate names a cause");
    if (!OWNER_CAUSES.includes(e.cause))
      no(
        `an owner decision is about ${OWNER_CAUSES.join(", ")}; anything else is blocked`,
      );
  }
  if (e.kind === "blocked") {
    if (!e.approach?.trim()) no("it needs the approach that failed");
    if (e.by !== loop.owner) no(`only ${loop.owner}, who has the task, records it`);
    if (triedApproaches(loop).some((a) => same(a) === same(e.approach!)))
      no("that approach already failed; try a different one");
  }
  const role = ROLE[e.kind];
  if (role && e.by !== loop[role]) no(`only the ${role}, ${loop[role]}, records it`);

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
    case "blocked":
      to = loop.stage;
      if (triedApproaches(loop).length + 1 >= MAX_ATTEMPTS) {
        to = "exception";
        next.resume = loop.stage;
      }
      break;
  }
  next.stage = to;
  next.owner =
    to === "owner_gate"
      ? "owner"
      : to === "in_review" || to === "awaiting_acceptance"
        ? loop.reviewer
        : loop.implementer;
  next.nextAction =
    to === "owner_gate"
      ? e.note
      : e.kind === "blocked" && to !== "exception"
        ? `Try a different approach: ${e.note}`
        : NEXT[to];
  next.history = [...loop.history, { ...e, to }];
  return next;
}

/** Every stored field is derived from the events. Any difference means the record was altered by hand. */
const DERIVED = ["stage", "owner", "failures", "nextAction", "resume"] as const;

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
    const wrong = DERIVED.filter((k) => replayed[k] !== loop[k]);
    return wrong.length
      ? `the stored state does not follow from its history (${wrong.join(", ")})`
      : undefined;
  } catch {
    return "the history is not a possible sequence of events";
  }
}
