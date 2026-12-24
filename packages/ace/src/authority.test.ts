import { describe, expect, it } from "vitest";

import { isDelegated, reservedIn, RESERVED_ACTIONS } from "./authority.ts";
import {
  answerConsultation,
  assign,
  createTask,
  emptyState,
  recordFailure,
  requestClarification,
  submitDeliverable,
} from "./engine.ts";
import { scheduleDueWork } from "./employees.ts";
import { emergencies, performance } from "./metrics.ts";
import { CONSULT_HOURS, STALE_HOURS, sweep } from "./operations.ts";
import { morningReport } from "./report.ts";
import { PERSON } from "./types.ts";
import type { Ctx } from "./types.ts";

let hour = 0;
let n = 0;
const ctx: Ctx = {
  now: () => new Date(Date.parse("2026-12-24T00:00:00Z") + hour * 3_600_000),
  newId: () => `id-${++n}`,
};
const sent = { channel: "connector" as const, provenance: "test" };
const setup = () => {
  hour = 0;
  const s = emptyState();
  const t = createTask(
    s,
    PERSON,
    {
      key: "k",
      title: "T",
      brief: "b",
      division: "d",
      ownerRole: "cro",
      reviewerRole: "cto",
    },
    ctx,
  );
  assign(s, "chief_of_staff", t.id, sent, ctx);
  return { s, t };
};

describe("delegation of authority", () => {
  it("delegates routine work only; reserved and unknown actions need Keith", () => {
    expect(RESERVED_ACTIONS.some(isDelegated)).toBe(false);
    expect(reservedIn(["research", "testing"])).toEqual([]);
    expect(reservedIn(["testing", "purchase", "anything_else"])).toEqual([
      "purchase",
      "unclassified",
    ]);
  });

  it("asks the other AI first, then Keith on a second question", () => {
    const { s, t } = setup();
    requestClarification(s, t.id, "Which one?", sent, ctx);
    expect(s.escalations).toHaveLength(0);
    answerConsultation(s, t.id, "The first.", false, sent, ctx);
    expect(t.status).toBe("assigned");
    requestClarification(s, t.id, "Sure?", sent, ctx);
    expect(t.status).toBe("blocked");
    expect(s.escalations).toHaveLength(1);
    expect(performance(s, ctx.now()).autonomousDecisions).toBe(1);
  });

  it("queues the question when the other AI says it is Keith's, or does not answer", () => {
    const a = setup();
    requestClarification(a.s, a.t.id, "Spend?", sent, ctx);
    answerConsultation(a.s, a.t.id, "His call.", true, sent, ctx);
    expect([a.t.status, a.s.escalations.length]).toEqual(["blocked", 1]);
    const b = setup();
    requestClarification(b.s, b.t.id, "Hello?", sent, ctx);
    hour = CONSULT_HOURS;
    sweep(b.s, ctx);
    sweep(b.s, ctx);
    expect(b.s.escalations).toHaveLength(1);
  });

  it("hands stalled or failing work to the other provider once", () => {
    const a = setup();
    hour = STALE_HOURS;
    sweep(a.s, ctx);
    expect([a.t.ownerRole, a.t.reviewerRole, a.t.status]).toEqual([
      "cto",
      "cro",
      "assigned",
    ]);
    hour = STALE_HOURS * 3;
    sweep(a.s, ctx);
    expect(a.t.ownerRole).toBe("cto");
    const b = setup();
    for (let i = 0; i < 3; i++) recordFailure(b.s, b.t.id, "x", ctx);
    expect([b.t.ownerRole, b.t.status]).toEqual(["cto", "assigned"]);
    for (let i = 0; i < 3; i++) recordFailure(b.s, b.t.id, "x", ctx);
    expect(b.t.status).toBe("blocked");
    expect(() => submitDeliverable(b.s, b.t.id, { body: "y" }, sent, ctx)).toThrow();
  });

  it("schedules all ten without piling up, and reports only what it can count", () => {
    hour = 0;
    const s = emptyState();
    expect(scheduleDueWork(s, ctx).length).toBeGreaterThan(5);
    hour = 24;
    expect(scheduleDueWork(s, ctx)).toEqual([]);
    const report = morningReport(s, ctx.now());
    expect(report).toContain("Revenue from this work: not measurable yet");
    expect(emergencies(s, ctx.now())).toEqual([]);
  });
});
