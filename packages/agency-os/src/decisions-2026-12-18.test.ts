import { describe, expect, it } from "vitest";

import {
  APPROVED_MONTHLY_CEILING_CENTS,
  DEFAULT_STAGE_PROBABILITY,
  PIPELINES,
  approveOffer,
  editOffer,
  budgetOf,
  budgetStatus,
  costByAgent,
  emptyState,
  offers,
  runAi,
  setStageProbability,
  stageProbabilities,
  type AgencyState,
  type AiProvider,
  type Ctx,
} from "./index.ts";

let n = 0;
const NOW = new Date("2026-12-18T12:00:00Z");
const ctx = (): Ctx => ({ now: () => NOW, newId: () => `d${++n}`, actor: "keith" });

describe("owner decisions 2026-12-18: stage probabilities", () => {
  it("uses the owner's planning values", () => {
    expect(DEFAULT_STAGE_PROBABILITY).toMatchObject({
      discovered: 0.05,
      qualified: 0.15,
      contacted: 0.25,
      responded: 0.4,
      meeting_scheduled: 0.5,
      proposal_submitted: 0.65,
      negotiation: 0.8,
      verbal_agreement: 0.9,
      closed_won: 1,
      closed_lost: 0,
    });
  });

  it("can be edited, validated, and never edits a closed stage", () => {
    const s = emptyState();
    setStageProbability(s, "qualified", 0.2);
    expect(stageProbabilities(s).qualified).toBe(0.2);
    expect(stageProbabilities(s).contacted).toBe(0.25);
    expect(() => setStageProbability(s, "qualified", 1.5)).toThrow(/between 0 and 1/);
    expect(() => setStageProbability(s, "closed_won", 0.5)).toThrow(/closed/);
  });
});

describe("owner decisions 2026-12-18: initial prices", () => {
  const byId = (id: string) => offers(emptyState()).find((o) => o.id === id)!;
  const total = (id: string) =>
    byId(id).components.reduce((a, c) => a + (c.amountCents ?? 0), 0);

  it("sets the planning prices, all still provisional", () => {
    expect(total("hscs_assessment")).toBe(49_500);
    expect(byId("website_standard").components.map((c) => c.amountCents)).toEqual([
      99_500, 4_900,
    ]);
    expect(total("managed_presence")).toBe(19_900);
    expect(byId("driver_placement").components.map((c) => c.amountCents)).toEqual([
      50_000, 100_000, 50_000,
    ]);
    expect(total("driver_placement")).toBe(200_000);
    expect(offers(emptyState()).every((o) => o.status === "provisional")).toBe(true);
  });

  it("marks consulting and custom AI as custom quote, with no list price", () => {
    for (const id of ["hscs_project", "fractional_ops", "ai_automation"]) {
      expect(byId(id).customQuote).toBe(true);
      expect(byId(id).components).toEqual([]);
    }
  });

  it("still needs payment terms before any offer, custom quotes included, is approved", () => {
    const s = emptyState();
    expect(() => approveOffer(s, "ai_automation", "keith", ctx())).toThrow(
      /payment terms/,
    );
  });

  it("holds driver recruitment: it cannot be approved until the legal hold is lifted in a reviewed change", () => {
    const s = emptyState();
    const o = byId("driver_placement");
    expect(o.legalHold).toMatch(/employment-agency licensing/);
    expect(o.components.map((c) => c.label)).toEqual([
      "Search activation",
      "Driver starts employment",
      "Verified 30-day retention",
    ]);
    editOffer(
      s,
      "driver_placement",
      { components: [], paymentTerms: "Terms drafted." },
      ctx(),
    );
    expect(() => approveOffer(s, "driver_placement", "keith", ctx())).toThrow(
      /legal hold/,
    );
  });

  it("creates the Venuewise offers as custom quotes and the three missing divisions", () => {
    for (const id of ["venuewise_hockey_iq", "venuewise_facilityhuddle"]) {
      expect(byId(id).customQuote).toBe(true);
      expect(byId(id).status).toBe("provisional");
    }
    expect(PIPELINES).toEqual(
      expect.arrayContaining([
        "hlg_bti",
        "venuewise_sports_intelligence",
        "five_star_sports_media",
      ]),
    );
  });
});

const provider = (inTok: number, outTok: number): AiProvider => ({
  name: "fake",
  complete: () =>
    Promise.resolve({ text: "ok", inputTokens: inTok, outputTokens: outTok }),
});

function aiOn(s: AgencyState, extra: Record<string, number> = {}) {
  s.settings = {
    ai: { enabled: true, inputCentsPerMTok: 100, outputCentsPerMTok: 500, ...extra },
  };
}

describe("owner decisions 2026-12-18: $50 monthly AI budget", () => {
  it("defaults to $50 a month and cannot be raised by a setting", () => {
    expect(APPROVED_MONTHLY_CEILING_CENTS).toBe(5_000);
    expect(budgetOf(emptyState()).monthlyCostCents).toBe(5_000);
    const s = emptyState();
    s.settings = { ai: { monthlyCostCents: 99_999 } };
    expect(budgetOf(s).monthlyCostCents).toBe(5_000);
  });

  it("attributes cost to the agent that caused it", async () => {
    const s = emptyState();
    aiOn(s, { dailyCostCents: 100_000 });
    const call = (agent: string, out: number) =>
      runAi(
        s,
        provider(1_000_000, out),
        { agent, purpose: "t", system: "s", prompt: "p" },
        (x) => x,
        () => "fb",
        NOW,
      );
    await call("research", 1_000_000); // 100 + 500 = 600 cents
    await call("sales", 0); // 100 cents
    await call("research", 0); // 100 cents
    expect(costByAgent(s, NOW)).toEqual([
      { agent: "research", calls: 2, costCents: 700 },
      { agent: "sales", calls: 1, costCents: 100 },
    ]);
  });

  it("warns at 80% and stops at the limit, falling back with a plain reason", async () => {
    const s = emptyState();
    aiOn(s, { dailyCalls: 100, dailyCostCents: 100_000 });
    const call = () =>
      runAi(
        s,
        provider(1_000_000, 0), // 100 cents each
        { agent: "research", purpose: "t", system: "s", prompt: "p" },
        (x) => x,
        () => "fb",
        NOW,
      );
    for (let i = 0; i < 40; i++) await call(); // 4,000 cents = 80%
    expect(budgetStatus(s, NOW)).toMatchObject({ spentCents: 4_000, level: "warning" });
    for (let i = 0; i < 10; i++) await call(); // 5,000 cents = 100%
    expect(budgetStatus(s, NOW).level).toBe("limit");
    const out = await call();
    expect(out.by).toBe("fallback");
    expect(out.reason).toMatch(/monthly|month/i);
    expect(budgetStatus(s, NOW).spentCents).toBe(5_000); // the blocked call cost nothing
  });
});
