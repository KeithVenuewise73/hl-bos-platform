import { describe, expect, it } from "vitest";

import { isDelegated, reservedIn, RESERVED_ACTIONS } from "./authority.ts";
import type { Initiative } from "./authority.ts";
import {
  acknowledge,
  answerConsultation,
  assign,
  createTask,
  emptyState,
  recordFailure,
  requestClarification,
  submitDeliverable,
  submitReview,
} from "./engine.ts";
import { scheduleDueWork } from "./employees.ts";
import { emergencies, performance } from "./metrics.ts";
import { CONSULT_HOURS, proposeWork, STALE_HOURS, sweep } from "./operations.ts";
import { morningReport } from "./report.ts";
import { PERSON, REVIEW_DIMENSIONS } from "./types.ts";
import type { Ctx, Review } from "./types.ts";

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

  it("decides routine engineering alone and escalates material decisions", () => {
    expect(reservedIn(["engineering_decision"])).toEqual([]);
    const material = [
      "business_decision",
      "security_risk_decision",
      "infrastructure_change",
      "high_risk_production_change",
    ];
    expect(reservedIn(material)).toEqual(material);
  });

  it("delegates production changes with safeguards, and reserves the rest", () => {
    expect(reservedIn(["merge_to_main", "production_deploy", "rollback"])).toEqual([]);
    expect(
      reservedIn([
        "production_db_change",
        "repository_visibility",
        "pricing_and_terms",
      ]),
    ).toHaveLength(3);
  });

  it("finishes a safeguarded change only with tests, rollback and a passed review", () => {
    const s = emptyState();
    const t = proposeWork(
      s,
      "openai",
      {
        title: "Deploy fix",
        brief: "b",
        ownerRole: "cro",
        actions: ["production_deploy"],
      },
      ctx,
    );
    expect([t.status, t.safeguards]).toEqual(["approved", ["production_deploy"]]);
    assign(s, "chief_of_staff", t.id, sent, ctx);
    acknowledge(s, t.id, "On it.", sent, ctx);
    expect(() => submitDeliverable(s, t.id, { body: "Deployed." }, sent, ctx)).toThrow(
      /Rollback/,
    );
    submitDeliverable(
      s,
      t.id,
      { body: "Done.\nTests: 12 pass\nRollback: redeploy the previous version" },
      sent,
      ctx,
    );
    expect(() => requestClarification(s, t.id, "?", sent, ctx)).toThrow(/review/);
    const findings = Object.fromEntries(
      REVIEW_DIMENSIONS.map((d) => [d, { rating: "pass", note: "ok" }]),
    ) as Review["findings"];
    const weak: Review["findings"] = {
      ...findings,
      test_evidence: { rating: "concern", note: "thin" },
    };
    expect(() =>
      submitReview(s, t.id, { verdict: "approve", findings: weak }, sent, ctx),
    ).toThrow(/safeguarded/);
    submitReview(s, t.id, { verdict: "approve", findings }, sent, ctx);
    expect(t.status).toBe("completed");
  });

  it("will not let a reused title shed controls", () => {
    const s = emptyState();
    const p = (actions: string[]) =>
      proposeWork(
        s,
        "openai",
        { title: "X", brief: "b", ownerRole: "cro", actions },
        ctx,
      );
    p(["research"]);
    expect(() => p(["production_deploy"])).toThrow(/new title/);
  });

  it("orders revenue initiatives as the CEO ranked them", () => {
    const s = emptyState();
    const add = (title: string, initiative: Initiative) =>
      proposeWork(
        s,
        "openai",
        { title, brief: "b", ownerRole: "cro", actions: ["analysis"], initiative },
        ctx,
      );
    const late = add("KDP", "amazon_kdp");
    const first = add("Consulting", "hscs_consulting");
    expect(first.priority).toBeLessThan(late.priority);
    expect(late.priority).toBeLessThan(2);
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
