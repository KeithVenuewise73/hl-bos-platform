import { MockAiProvider } from "@hl-bos/agency-os";
import { describe, expect, it, vi } from "vitest";

import {
  agent,
  assign,
  assignVendor,
  auditIntact,
  catalogProducts,
  commandCenter,
  createInitiative,
  createTask,
  decide,
  emergencyStop,
  emptyState,
  executeTask,
  exportPacket,
  importReply,
  knowledgeFor,
  OpenAiProvider,
  PERSON,
  putKnowledge,
  recordSpendAuthorization,
  REVIEW_DIMENSIONS,
  runPilot,
  sensitiveIn,
  submitReview,
  acknowledge,
  submitDeliverable,
  resume,
  unblock,
} from "./index.ts";
import type { AceState, Ctx, Rating, Review } from "./index.ts";

const ctx = (): Ctx => {
  let n = 0;
  return { now: () => new Date("2026-12-23T12:00:00Z"), newId: () => `id${++n}` };
};
const sim = { channel: "simulated" as const, provenance: "test" };
const bridge = { channel: "github_bridge" as const, provenance: "test" };
const findings = (rating: Rating) =>
  Object.fromEntries(
    REVIEW_DIMENSIONS.map((d) => [d, { rating, note: "n" }]),
  ) as Review["findings"];
const base = { brief: "b", division: "d" };
const persist = () => Promise.resolve();
const opts = { persist, otherSpendCents: 0 };
const reply = (o: object) => "```ace-reply\n" + JSON.stringify(o) + "\n```";

function assigned(s: AceState, c: Ctx, extra: object = {}) {
  const t = createTask(
    s,
    PERSON,
    {
      key: "k",
      title: "T",
      ownerRole: "cto",
      reviewerRole: "director_qa",
      ...base,
      ...extra,
    },
    c,
  );
  assign(s, "chief_of_staff", t.id, sim, c);
  return t;
}

describe("tasks and approval", () => {
  it("does not create a duplicate for the same key", () => {
    const s = emptyState(),
      c = ctx();
    const a = createTask(
      s,
      PERSON,
      { key: "k", title: "T", ownerRole: "cto", ...base },
      c,
    );
    expect(
      createTask(s, PERSON, { key: "k", title: "Other", ownerRole: "coo", ...base }, c),
    ).toBe(a);
    expect(s.tasks).toHaveLength(1);
  });

  it("holds a gated task until Keith, and only Keith, decides", () => {
    const s = emptyState(),
      c = ctx();
    const t = createTask(
      s,
      agent("coo"),
      {
        key: "k",
        title: "T",
        ownerRole: "vp_engineering",
        needs: ["purchase"],
        ...base,
      },
      c,
    );
    expect(t.status).toBe("awaiting_approval");
    expect(() => assign(s, "coo", t.id, sim, c)).toThrow();
    const id = s.approvals[0]!.id;
    expect(() => decide(s, agent("coo"), id, true, "", c)).toThrow("Only Keith");
    expect(() => decide(s, PERSON, id, false, " ", c)).toThrow("Say why");
    decide(s, PERSON, id, true, "", c);
    expect(t.status).toBe("approved");
    expect(() => decide(s, PERSON, id, true, "", c)).toThrow("no longer waiting");
  });

  it("waits for dependencies and blocks dependents of a rejected task", () => {
    const s = emptyState(),
      c = ctx();
    const a = createTask(
      s,
      PERSON,
      { key: "a", title: "A", ownerRole: "cto", needs: ["purchase"], ...base },
      c,
    );
    const b = createTask(
      s,
      PERSON,
      { key: "b", title: "B", ownerRole: "coo", dependsOn: [a.id], ...base },
      c,
    );
    expect(() => assign(s, "coo", b.id, sim, c)).toThrow(/waiting on: A|cannot become/);
    decide(s, PERSON, s.approvals[0]!.id, false, "no", c);
    expect(b.status).toBe("blocked");
    expect(() => unblock(s, PERSON, b.id, "go", c)).toThrow("still waiting");
  });

  it("stops all AI work on the emergency stop, and only a person can stop or resume", () => {
    const s = emptyState(),
      c = ctx();
    const t = assigned(s, c);
    expect(() => emergencyStop(s, agent("cto"), "x", c)).toThrow("Only Keith");
    emergencyStop(s, PERSON, "test", c);
    expect(() => acknowledge(s, t.id, "ok", sim, c)).toThrow("Emergency stop");
    expect(t.status).toBe("assigned");
    expect(() => resume(s, agent("cto"), c)).toThrow("Only Keith");
    resume(s, PERSON, c);
    acknowledge(s, t.id, "ok", sim, c);
    expect(t.status).toBe("in_progress");
  });

  it("detects a changed audit record", () => {
    const s = emptyState(),
      c = ctx();
    assigned(s, c);
    expect(auditIntact(s)).toBe(true);
    s.audit[1]!.detail = "edited";
    expect(auditIntact(s)).toBe(false);
  });
});

describe("independent review", () => {
  const underReview = (s: AceState, c: Ctx) => {
    const t = assigned(s, c);
    acknowledge(s, t.id, "ok", bridge, c);
    submitDeliverable(s, t.id, { body: "work" }, bridge, c);
    return t;
  };

  it("refuses a reviewer on the author's provider, at creation and after reassignment", () => {
    const s = emptyState(),
      c = ctx();
    expect(() =>
      createTask(
        s,
        PERSON,
        {
          key: "x",
          title: "T",
          ownerRole: "cto",
          reviewerRole: "vp_engineering",
          ...base,
        },
        c,
      ),
    ).toThrow("different AI provider");
    const t = underReview(s, c);
    assignVendor(s, PERSON, "director_qa", "anthropic", c);
    expect(() =>
      submitReview(
        s,
        t.id,
        { verdict: "approve", findings: findings("pass") },
        bridge,
        c,
      ),
    ).toThrow("different AI provider");
  });

  it("will not approve failed or unassessed work", () => {
    const s = emptyState(),
      c = ctx();
    const t = underReview(s, c);
    expect(() =>
      submitReview(
        s,
        t.id,
        { verdict: "approve", findings: findings("fail") },
        bridge,
        c,
      ),
    ).toThrow("failed check");
    expect(() =>
      submitReview(
        s,
        t.id,
        { verdict: "approve", findings: findings("not_assessed") },
        bridge,
        c,
      ),
    ).toThrow("every point");
    submitReview(
      s,
      t.id,
      { verdict: "approve", findings: findings("pass") },
      bridge,
      c,
    );
    expect(t.assurance).toBe("independent");
  });

  it("escalates instead of looping forever", () => {
    const s = emptyState(),
      c = ctx();
    const t = underReview(s, c);
    for (let i = 0; i < 2; i++) {
      submitReview(
        s,
        t.id,
        { verdict: "revise", findings: findings("concern") },
        bridge,
        c,
      );
      submitDeliverable(s, t.id, { body: `again ${i}` }, bridge, c);
    }
    submitReview(
      s,
      t.id,
      { verdict: "revise", findings: findings("concern") },
      bridge,
      c,
    );
    expect(t.status).toBe("blocked");
    expect(s.escalations).toHaveLength(1);
  });
});

describe("providers and spend", () => {
  const priced = (s: AceState, c: Ctx) => {
    recordSpendAuthorization(s, PERSON, 5000, c);
    s.spend.vendors.anthropic = {
      model: "m",
      inputCentsPerMTok: 10,
      outputCentsPerMTok: 50,
      monthlyCapCents: 2500,
    };
  };
  const fake = () => new MockAiProvider(() => "answer");
  const paid = () => Object.assign(fake(), { name: "anthropic" });

  it("runs the mock for free and labels it simulated", async () => {
    const s = emptyState(),
      c = ctx();
    const t = assigned(s, c);
    expect((await executeTask(s, t.id, fake(), c, opts)).done).toBe(true);
    expect(t.deliverable?.channel).toBe("simulated");
    expect(s.usage).toHaveLength(0);
  });

  it("makes no paid call without authorization, a price, and room in every limit", async () => {
    const s = emptyState(),
      c = ctx();
    const t = assigned(s, c);
    const p = paid();
    expect((await executeTask(s, t.id, p, c, opts)).reason).toContain(
      "not been authorized",
    );
    recordSpendAuthorization(s, PERSON, 5000, c);
    expect((await executeTask(s, t.id, p, c, opts)).reason).toContain("price");
    priced(s, c);
    expect(
      (await executeTask(s, t.id, p, c, { persist, otherSpendCents: 5000 })).reason,
    ).toContain("monthly");
    s.spend.vendors.anthropic.monthlyCapCents = 0;
    expect((await executeTask(s, t.id, p, c, opts)).reason).toContain(
      "anthropic limit",
    );
    s.spend.vendors.anthropic.monthlyCapCents = 2500;
    s.spend.perTaskCapCents = 0;
    expect((await executeTask(s, t.id, p, c, opts)).reason).toContain("one task");
    expect(p.calls).toBe(0);
    expect(t.attempts).toBe(0);
  });

  it("caps the authorization at $50 and lets only Keith give it", () => {
    const s = emptyState(),
      c = ctx();
    expect(() => recordSpendAuthorization(s, PERSON, 5001, c)).toThrow();
    expect(() => recordSpendAuthorization(s, agent("cfo"), 100, c)).toThrow(
      "Only Keith",
    );
  });

  it("records cost for a paid call and saves the hold before calling", async () => {
    const s = emptyState(),
      c = ctx();
    const t = assigned(s, c);
    priced(s, c);
    const p = paid();
    const saved = vi.fn(() =>
      Promise.resolve(void expect(p.calls).toBe(saved.mock.calls.length - 1)),
    );
    await executeTask(s, t.id, p, c, { persist: saved, otherSpendCents: 0 });
    expect(saved).toHaveBeenCalled();
    expect(s.usage[0]).toMatchObject({
      provider: "anthropic",
      taskId: t.id,
      status: "settled",
    });
    expect(commandCenter(s, c.now()).spend.spentCents).toBeGreaterThan(0);
  });

  it("discards an answer that looks like it holds a secret, and counts the attempt", async () => {
    const s = emptyState(),
      c = ctx();
    const t = assigned(s, c);
    const r = await executeTask(
      s,
      t.id,
      new MockAiProvider(() => "write to a@b.co"),
      c,
      opts,
    );
    expect(r).toMatchObject({ done: false });
    expect(t).toMatchObject({ status: "assigned", attempts: 1 });
  });

  it("retries, hands to the other provider, then blocks and escalates", async () => {
    const s = emptyState(),
      c = ctx();
    const t = assigned(s, c);
    const first = t.ownerRole;
    const bad = new MockAiProvider(() => "");
    for (let i = 0; i < 3; i++) await executeTask(s, t.id, bad, c, opts);
    if (t.reviewerRole) {
      expect([t.status, t.reviewerRole]).toEqual(["assigned", first]);
      for (let i = 0; i < 3; i++) await executeTask(s, t.id, bad, c, opts);
    }
    expect(t.status).toBe("blocked");
    expect(s.escalations).toHaveLength(1);
    await expect(executeTask(s, t.id, bad, c, opts)).rejects.toThrow();
  });

  it("sends the OpenAI request with no storage and reads usage", async () => {
    const f = vi.fn((_u: string, init: RequestInit) => {
      expect(JSON.parse(init.body as string)).toMatchObject({
        store: false,
        max_output_tokens: 10,
        input: "p",
      });
      return Promise.resolve(
        new Response(
          JSON.stringify({
            output: [{ content: [{ type: "output_text", text: "hi" }] }],
            usage: { input_tokens: 3, output_tokens: 1 },
          }),
        ),
      );
    });
    const p = new OpenAiProvider("k", f as unknown as typeof fetch);
    await expect(
      p.complete(
        { purpose: "t", system: "s", prompt: "p" },
        { model: "m", maxOutputTokens: 10 },
      ),
    ).resolves.toEqual({ text: "hi", inputTokens: 3, outputTokens: 1 });
  });

  it("treats a server error as possibly billed", async () => {
    const p = new OpenAiProvider("k", () =>
      Promise.resolve(new Response("", { status: 500 })),
    );
    await expect(
      p.complete(
        { purpose: "t", system: "s", prompt: "p" },
        { model: "m", maxOutputTokens: 10 },
      ),
    ).rejects.toMatchObject({ billed: "unknown" });
  });
});

describe("bridge", () => {
  it("accepts a reply once, only from the awaited role, and never an approval", () => {
    const s = emptyState(),
      c = ctx();
    const t = assigned(s, c);
    const ack = reply({
      taskId: t.id,
      role: "cto",
      type: "acknowledgment",
      body: "on it",
    });
    expect(() =>
      importReply(
        s,
        reply({ taskId: t.id, role: "cto", type: "approval", body: "yes" }),
        "v",
        c,
      ),
    ).toThrow("only acknowledge");
    expect(() =>
      importReply(
        s,
        reply({ taskId: t.id, role: "coo", type: "acknowledgment", body: "me" }),
        "v",
        c,
      ),
    ).toThrow("waiting for Chief Technology");
    expect(importReply(s, ack, "Pasted by Keith", c)).toBe("imported");
    expect(importReply(s, ack, "Pasted by Keith", c)).toBe("duplicate");
    expect(t.status).toBe("in_progress");
    expect(s.messages.at(-1)).toMatchObject({ channel: "github_bridge" });
  });

  it("refuses secrets and contact details", () => {
    for (const bad of [
      "sk-abcdefghijklmnop1234",
      "someone@example.com",
      "PIN = '0000'",
      "716-555-0100",
    ])
      expect(sensitiveIn(bad)).toBeDefined();
    expect(
      sensitiveIn("Founder price $4.99 for 150 families at 1679b7e"),
    ).toBeUndefined();
  });

  it("puts only public knowledge in a packet", () => {
    const s = emptyState(),
      c = ctx();
    const k = { category: "pricing" as const, sources: [{ title: "s", uri: "u" }] };
    putKnowledge(
      s,
      PERSON,
      { ...k, id: "a", title: "open", body: "PUBLICFACT", visibility: "public" },
      c,
    );
    putKnowledge(
      s,
      PERSON,
      { ...k, id: "b", title: "closed", body: "INTERNALFACT", visibility: "internal" },
      c,
    );
    const t = assigned(s, c);
    const { markdown } = exportPacket(s, t.id);
    expect(markdown).toContain("PUBLICFACT");
    expect(markdown).not.toContain("INTERNALFACT");
    expect(knowledgeFor(s, "internal")).toHaveLength(2);
    expect(() =>
      putKnowledge(
        s,
        agent("cfo"),
        { ...k, id: "a", title: "x", body: "y", visibility: "public" },
        c,
      ),
    ).toThrow();
    expect(
      putKnowledge(
        s,
        PERSON,
        { ...k, id: "a", title: "open", body: "new", visibility: "public" },
        c,
      ).history,
    ).toHaveLength(1);
  });
});

describe("pipeline and pilot", () => {
  it("chains the factory stages behind the build and launch gates", () => {
    const s = emptyState(),
      c = ctx();
    const ts = createInitiative(s, PERSON, { key: "i", name: "I", division: "d" }, c);
    expect(ts).toHaveLength(10);
    expect(
      ts.filter((t) => t.status === "awaiting_approval").map((t) => t.key),
    ).toEqual(["i:development", "i:launch"]);
    expect(ts.slice(1).every((t, i) => t.dependsOn[0] === ts[i]!.id)).toBe(true);
    expect(catalogProducts().some((p) => p.key === "home_huddle")).toBe(true);
  });

  it("runs the pilot honestly and only once", () => {
    const s = emptyState(),
      c = ctx();
    const p = runPilot(s, c);
    runPilot(s, c);
    expect(s.tasks).toHaveLength(3);
    expect(p.assessment).toMatchObject({ status: "completed", assurance: "simulated" });
    expect(p.independentReview.status).toBe("assigned");
    expect(p.releaseGates.status).toBe("awaiting_approval");
    const thread = s.messages.filter((m) => m.taskId === p.assessment.id);
    expect(thread.map((m) => m.type)).toEqual([
      "assignment",
      "acknowledgment",
      "response",
      "review",
    ]);
    expect(thread.map((m) => m.channel)).toEqual([
      "simulated",
      "github_bridge",
      "github_bridge",
      "simulated",
    ]);
    expect(exportPacket(s, p.independentReview.id).markdown).toContain(
      "NOT READY TO SELL",
    );
    expect(auditIntact(s)).toBe(true);
  });
});

describe("venture links", () => {
  it("points every step at its venture record and refuses to reuse the name for another", () => {
    const s = emptyState();
    let n = 0;
    const c = { now: () => new Date("2026-12-24T00:00:00Z"), newId: () => `v-${++n}` };
    const base = { key: "hub", name: "Hub", division: "d" };
    const ts = createInitiative(
      s,
      PERSON,
      { ...base, ventureKey: "youth-team-hub" },
      c,
    );
    expect(
      ts.every((t) => t.links.some((l) => l.uri === "/ventures/youth-team-hub")),
    ).toBe(true);
    expect(() =>
      createInitiative(s, PERSON, { ...base, ventureKey: "rink-facility-booking" }, c),
    ).toThrow("already exists");
    expect(
      createInitiative(s, PERSON, { ...base, ventureKey: "youth-team-hub" }, c),
    ).toHaveLength(ts.length);
  });
});
