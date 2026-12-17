import { describe, expect, it } from "vitest";

import {
  applyImport,
  createOpportunity,
  dashboard,
  emptyState,
  forecast,
  scoreAll,
  setOpportunityLines,
  setValue,
  valueOf,
  type AgencyState,
  type Ctx,
} from "./index.ts";

let n = 0;
const NOW = new Date("2026-12-17T12:00:00Z");
const ctx = (): Ctx => ({ now: () => NOW, newId: () => `v${++n}`, actor: "keith" });

function world(): { s: AgencyState; opp: string; co: string } {
  const s = emptyState();
  applyImport(
    s,
    [{ legalName: "Val Co", region: "NY", identifiers: [], facts: [] }],
    "x",
    ctx(),
  );
  const co = s.companies[0]!.id;
  const opp = createOpportunity(
    s,
    { companyId: co, pipeline: "hscs_consulting" },
    ctx(),
  );
  return { s, opp, co };
}
const line = (o: Record<string, unknown> = {}) => ({
  serviceId: "transportation_consulting",
  quantity: 1,
  assumptions: ["Owner estimate"],
  ...o,
});

describe("structured opportunity values", () => {
  it("counts each component once and keeps recurring apart from one-time", () => {
    const v = valueOf([
      {
        id: "a",
        serviceId: "x",
        quantity: 2,
        oneTimeCents: 100_000,
        recurringMonthlyCents: 10_000,
        recurringMonths: 12,
        assumptions: ["a"],
        evidence: [],
      },
      {
        id: "b",
        serviceId: "y",
        quantity: 3,
        placementCents: 150_000,
        assumptions: ["a"],
        evidence: [],
      },
      {
        id: "c",
        serviceId: "z",
        quantity: 1,
        commissionCents: 50_000,
        assumptions: ["a"],
        evidence: [],
      },
    ]);
    expect(v).toMatchObject({
      oneTimeCents: 200_000,
      recurringCents: 240_000,
      monthlyRecurringCents: 20_000,
      placementCents: 450_000,
      commissionCents: 50_000,
      estimatedCents: 940_000,
    });
  });

  it("leaves unknown unknown: no money fields means no value, not zero", () => {
    const { s, opp } = world();
    const v = setOpportunityLines(s, opp, [line()], {}, ctx());
    expect(v.estimatedCents).toBeUndefined();
    expect(v.unknownLines).toBe(1);
    expect(s.opportunities![0]!.valueCents).toBeUndefined();
    expect(forecast(s).unestimated).toBe(1);
    expect(forecast(s).potentialCents).toBe(0);
  });

  it("refuses double counting and invalid input", () => {
    const { s, opp } = world();
    const bad = (l: Record<string, unknown>, re: RegExp) =>
      expect(() => setOpportunityLines(s, opp, [line(l)], {}, ctx())).toThrow(re);
    bad(
      { placementCents: 100, commissionCents: 100 },
      /placement fee or by a commission/,
    );
    bad({ serviceId: "nope", oneTimeCents: 1 }, /not in the catalog/);
    bad({ quantity: 0, oneTimeCents: 1 }, /Quantity/);
    bad({ oneTimeCents: -5 }, /whole number of cents/);
    bad({ oneTimeCents: 1.5 }, /whole number of cents/);
    bad({ recurringMonths: 6, oneTimeCents: 1 }, /without a monthly amount/);
    bad({ assumptions: [], oneTimeCents: 1 }, /assumption/);
    expect(() =>
      setOpportunityLines(
        s,
        opp,
        [line({ oneTimeCents: 5 }), line({ oneTimeCents: 5 })],
        {},
        ctx(),
      ),
    ).toThrow(/twice/);
    expect(() => setOpportunityLines(s, opp, [], { probability: 2 }, ctx())).toThrow(
      /Probability/,
    );
    expect(() =>
      setOpportunityLines(s, opp, [], { expectedClose: "2020-01-01" }, ctx()),
    ).toThrow(/past/);
  });

  it("feeds one number to reports, blocks typing over it, and keeps quotes and revenue separate", () => {
    const { s, opp } = world();
    setOpportunityLines(
      s,
      opp,
      [line({ oneTimeCents: 200_000, recurringMonthlyCents: 5_000 })],
      { probability: 0.5, expectedClose: "2027-03-31" },
      ctx(),
    );
    expect(s.opportunities![0]).toMatchObject({
      valueCents: 260_000,
      valueBasis: "lines",
    });
    expect(() => setValue(s, opp, 1, undefined, ctx())).toThrow(/comes from its lines/);
    const f = forecast(s);
    expect(f).toMatchObject({
      potentialCents: 260_000,
      weightedCents: 130_000,
      contractedCents: 0,
      quotedCents: 0,
    });
    expect(f.byCloseMonth).toEqual({ "2027-03": 130_000 });
    expect(dashboard(s, {}, NOW).forecast.potentialCents).toBe(260_000);
  });

  it("feeds revenue potential in the score from the estimate, and not from a recommendation count", () => {
    const { s, opp, co } = world();
    scoreAll(s, NOW);
    expect(s.scores[0]!.unknown).toContain(
      "Revenue potential: estimated first-year value of this company's best open opportunity",
    );
    s.companies[0]!.recommendations = [
      {
        serviceId: "a",
        confidence: "inferred",
        reason: "r",
        evidence: [],
        advertisable: false,
        source: "rules",
      },
    ];
    scoreAll(s, NOW);
    expect(s.scores[0]!.parts.some((p) => p.rule.startsWith("Revenue potential"))).toBe(
      false,
    );
    setOpportunityLines(s, opp, [line({ oneTimeCents: 500_000 })], {}, ctx());
    scoreAll(s, NOW);
    const part = s.scores
      .find((x) => x.companyId === co)!
      .parts.find((p) => p.rule.startsWith("Revenue potential"))!;
    expect(part.points).toBe(5);
    expect(part.evidence).toMatch(/structured estimate, not a quotation/);
  });
});
