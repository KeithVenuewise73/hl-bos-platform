import { describe, expect, it } from "vitest";
import {
  acquisitionSuitability,
  EMPTY_RESEARCH,
  MARKET_FACTORS,
  RATING_TO_SCORE,
  researchFor,
  validateResearch,
  type FactorResearch,
  type MarketResearch,
  type ResearchData,
  type RepoFacts,
} from "./research";
import { RESEARCH } from "./research-data";
import { adviceFor, scoreCandidate, scoreDimensions } from "./candidates";
import type { TriagedRepo } from "./triage";

const src = [{ title: "A page", url: "https://example.com/a", supports: "x" }];
const factor = (o: Partial<FactorResearch> = {}): FactorResearch => ({
  rating: 3,
  confidence: "medium",
  summary: "A reasonable explanation of the rating in plain words.",
  sources: src,
  ...o,
});
const market = (
  over: Partial<Record<(typeof MARKET_FACTORS)[number], FactorResearch>> = {},
): MarketResearch => ({
  key: "m",
  label: "A market",
  appliesTo: ["acme/thing"],
  factors: {
    market_pain: factor(),
    revenue_potential: factor({
      observedPrices: [
        {
          vendor: "V",
          plan: "P",
          price: "$10",
          unit: "per month",
          url: "https://example.com/p",
        },
      ],
    }),
    time_to_revenue: factor({ basis: "judgement", confidence: "low", sources: [] }),
    competitive_pressure: factor({
      competitors: [{ name: "C", url: "https://example.com/c", note: "big" }],
    }),
    ai_leverage: factor(),
    ...over,
  },
});
const facts: RepoFacts = {
  fullName: "acme/thing",
  ownerType: "User",
  archived: false,
  pushedAt: "2026-10-01T00:00:00Z",
  license: "MIT",
  homepage: null,
  forks: 5,
  stars: 500,
};
const data = (m: MarketResearch = market()): ResearchData => ({
  researchedOn: "2026-12-01",
  markets: [m],
  candidates: [
    {
      repo: "acme/thing",
      maintainerStructure: "one person",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "none",
      licenceNote: "MIT",
      openness: "none",
      cautions: [],
      sources: src,
    },
  ],
  repoFacts: [facts],
  limitations: [],
  spotChecks: [],
});

describe("rating scale", () => {
  it("maps the five ratings to fixed scores, higher is better", () => {
    expect([1, 2, 3, 4, 5].map((r) => RATING_TO_SCORE[r])).toEqual([
      10, 30, 50, 70, 90,
    ]);
  });
});

describe("validateResearch — keeps unsourced research out", () => {
  it("accepts well-formed research", () => {
    expect(validateResearch(data())).toEqual([]);
  });
  it("rejects a rating with no source, no price, or no competitor", () => {
    expect(
      validateResearch(data(market({ market_pain: factor({ sources: [] }) }))).join(
        " ",
      ),
    ).toContain("NO source");
    expect(
      validateResearch(
        data(market({ revenue_potential: factor({ observedPrices: [] }) })),
      ).join(" "),
    ).toContain("observed price");
    expect(
      validateResearch(
        data(market({ competitive_pressure: factor({ competitors: [] }) })),
      ).join(" "),
    ).toContain("naming any competitor");
  });
  it("lets only time to revenue be a judgement, and only at low confidence", () => {
    expect(
      validateResearch(
        data(
          market({
            market_pain: factor({ basis: "judgement", confidence: "low", sources: [] }),
          }),
        ),
      ).join(" "),
    ).toContain("only time_to_revenue");
    expect(
      validateResearch(
        data(
          market({
            time_to_revenue: factor({
              basis: "judgement",
              confidence: "medium",
              sources: [],
            }),
          }),
        ),
      ).join(" "),
    ).toContain("low confidence");
  });
  it("rejects out-of-range ratings, non-https links and missing facts", () => {
    expect(
      validateResearch(data(market({ ai_leverage: factor({ rating: 7 }) }))).join(" "),
    ).toContain("not 1-5");
    expect(
      validateResearch(
        data(
          market({
            ai_leverage: factor({
              sources: [{ title: "t", url: "http://x.com", supports: "" }],
            }),
          }),
        ),
      ).join(" "),
    ).toContain("https");
    const d = data();
    d.repoFacts = [];
    expect(validateResearch(d).join(" ")).toContain("no measured repository facts");
  });
  it("lets a null rating stand (not found is allowed) without needing a source", () => {
    expect(
      validateResearch(
        data(market({ ai_leverage: factor({ rating: null, sources: [] }) })),
      ),
    ).toEqual([]);
  });
  it("THE COMMITTED RESEARCH PASSES: no unsourced rating is in the data", () => {
    expect(validateResearch(RESEARCH)).toEqual([]);
    expect(RESEARCH.markets.length).toBeGreaterThan(0);
  });
  it("covers each researched repository exactly once, in one market", () => {
    const all = RESEARCH.markets.flatMap((m) => m.appliesTo);
    expect(new Set(all).size).toBe(all.length);
    expect(all).toHaveLength(40);
  });
  it("records the independent re-checks, including the claim that did not hold", () => {
    expect(RESEARCH.spotChecks.some((c) => c.outcome === "contradicted")).toBe(true);
    expect(RESEARCH.spotChecks.some((c) => c.outcome === "confirmed")).toBe(true);
  });
});

describe("acquisition suitability — a written rule over measured facts", () => {
  const asOf = "2026-12-01";
  it("rates a permissive, active, single-owner project highest", () => {
    const r = acquisitionSuitability(
      facts,
      { commercialEntity: false, contributorsStated: null },
      asOf,
    );
    expect(r.rating).toBe(5);
    expect(r.score).toBe(90);
  });
  it("lowers it for a company-run product, copyleft, archived or stale projects", () => {
    expect(
      acquisitionSuitability(
        facts,
        { commercialEntity: true, contributorsStated: null },
        asOf,
      ).rating,
    ).toBe(4); // 3 base +1 permissive licence +1 active -1 company-run product
    expect(
      acquisitionSuitability({ ...facts, license: "AGPL-3.0" }, undefined, asOf).rating,
    ).toBeLessThan(5);
    expect(
      acquisitionSuitability({ ...facts, archived: true }, undefined, asOf).rating,
    ).toBeLessThanOrEqual(3);
    expect(
      acquisitionSuitability(
        { ...facts, pushedAt: "2023-01-01T00:00:00Z" },
        undefined,
        asOf,
      ).rating,
    ).toBeLessThanOrEqual(3);
    // An organisation gets no single-owner bonus: 3 +1 +1 = 5. Stating 80 contributors takes one off.
    const org = { ...facts, ownerType: "Organization" as const };
    expect(
      acquisitionSuitability(
        org,
        { commercialEntity: false, contributorsStated: null },
        asOf,
      ).rating,
    ).toBe(5);
    expect(
      acquisitionSuitability(
        org,
        { commercialEntity: false, contributorsStated: 80 },
        asOf,
      ).rating,
    ).toBe(4);
  });
  it("always stays within 1–5", () => {
    const worst = acquisitionSuitability(
      { ...facts, license: null, archived: true, ownerType: "Organization" },
      { commercialEntity: true, contributorsStated: 99 },
      asOf,
    );
    expect(worst.rating).toBe(1);
  });
});

const repo = (o: Partial<TriagedRepo> = {}): TriagedRepo => ({
  fullName: "acme/thing",
  url: "https://github.com/acme/thing",
  description:
    "A reasonably long description of a useful open-source project for businesses.",
  stars: 800,
  language: "TypeScript",
  license: "MIT",
  popularity: 70,
  suitability: 80,
  area: "transformation",
  areaBasis: "matched crm",
  areaValue: 0.9,
  topics: [],
  pushedAt: "2026-10-01T00:00:00Z",
  archived: false,
  forks: 40,
  foundByCount: 3,
  categories: ["crm"],
  notAProductReasons: [],
  ...o,
});

describe("research in the score", () => {
  it("adds the researched factors and scores all eleven when everything is rated", () => {
    const c = scoreCandidate(
      repo({ description: "Open-source invoicing and CRM for small business" }),
      "T",
      "2026-12-01",
      data(),
    );
    expect(c.scoredCount).toBe(11);
    expect(c.notResearched).toEqual([]);
    expect(c.research?.researchedOn).toBe("2026-12-01");
    const ttr = c.dimensions.find((d) => d.key === "time_to_revenue")!;
    expect(ttr.judgement).toBe(true);
    expect(ttr.confidence).toBe("low");
    expect(
      c.dimensions.find((d) => d.key === "market_pain")!.sources.length,
    ).toBeGreaterThan(0);
  });
  it("leaves a not-found factor unscored instead of counting it as zero", () => {
    const d = data(market({ ai_leverage: factor({ rating: null, sources: [] }) }));
    const c = scoreCandidate(
      repo({ description: "Open-source invoicing and CRM for small business" }),
      "T",
      "2026-12-01",
      d,
    );
    expect(c.dimensions.find((x) => x.key === "ai_leverage")).toBeUndefined();
    expect(c.notResearched.map((n) => n.key)).toContain("ai_leverage");
  });
  it("is unchanged for a repository that has no research", () => {
    expect(researchFor("nobody/nothing", EMPTY_RESEARCH)).toBeNull();
    const dims = scoreDimensions(
      repo({ fullName: "nobody/nothing" }),
      "2026-12-01",
      EMPTY_RESEARCH,
    );
    expect(dims.every((d) => !d.researched)).toBe(true);
  });
  it("a blocking caution overrides a favourable score", () => {
    const d = data();
    d.candidates[0]!.cautions = [
      { text: "Relies on unofficial APIs.", blocksBuild: true },
    ];
    const c = scoreCandidate(
      repo({ description: "Open-source invoicing and CRM for small business" }),
      "T",
      "2026-12-01",
      d,
    );
    expect(c.advice.recommendation).toBe("watch");
    expect(c.advice.rationale).toContain("Relies on unofficial APIs");
  });
});

describe("advice uses the research", () => {
  const strong = { fit: 85, ease: 80, leverage: 100 };
  const r = { archived: false, license: "MIT", popularity: 70 };
  it("says watch when buyers do not feel or pay for the problem, and says which", () => {
    expect(
      adviceFor(r, { ...strong, market: { pain: 20, revenue: 70, competition: 70 } })
        .rationale,
    ).toContain("little evidence");
    expect(
      adviceFor(r, { ...strong, market: { pain: 70, revenue: 30, competition: 70 } })
        .rationale,
    ).toContain("sell cheaply");
  });
  it("says partner, not build, when the market is crowded", () => {
    expect(
      adviceFor(r, { ...strong, market: { pain: 70, revenue: 70, competition: 10 } })
        .recommendation,
    ).toBe("partner");
  });
  it("still says build when the market is healthy", () => {
    expect(
      adviceFor(r, { ...strong, market: { pain: 70, revenue: 70, competition: 70 } })
        .recommendation,
    ).toBe("build");
  });
  it("does not penalise revenue or competition that was not found", () => {
    expect(
      adviceFor(r, {
        ...strong,
        market: { pain: 70, revenue: null, competition: null },
      }).recommendation,
    ).toBe("build");
  });
  it("will not recommend building or partnering when no evidence of pain was found", () => {
    const a = adviceFor(r, {
      ...strong,
      market: { pain: null, revenue: 70, competition: 70 },
    });
    expect(a.recommendation).toBe("watch");
    expect(a.rationale).toContain("little evidence");
  });
});
