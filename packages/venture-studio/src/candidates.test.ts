import { CAPABILITIES } from "@hl-bos/catalog";
import { describe, expect, it } from "vitest";
import {
  adviceFor,
  buildCandidates,
  CAPABILITY_KEYWORDS,
  evidenceQuality,
  NOT_RESEARCHED,
  relatedCapabilities,
  SCORED_DIMENSIONS,
  scoreCandidate,
} from "./candidates";
import type { Triage, TriagedRepo } from "./triage";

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
  areaBasis: "matched crm, invoicing",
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

const ASOF = "2026-11-28";

describe("the HL-BOS building-block map", () => {
  it("only names capabilities that really exist in the catalog (so it cannot drift)", () => {
    const names = new Set(CAPABILITIES.map((c) => c.displayName));
    for (const e of CAPABILITY_KEYWORDS) expect(names.has(e.capability)).toBe(true);
  });

  it("uses no generic words that would match nearly every project", () => {
    const generic = [
      "dashboard",
      "analytics",
      "automation",
      "workflow",
      "integration",
      "email",
      "reporting",
    ];
    for (const e of CAPABILITY_KEYWORDS)
      for (const t of e.terms) expect(generic).not.toContain(t);
  });

  it("finds a related capability from specific words, and none from generic ones", () => {
    const inv = relatedCapabilities(
      repo({
        fullName: "a/inkvoice",
        description: "Open-source invoicing for freelancers",
        topics: [],
      }),
    );
    expect(inv.map((c) => c.name)).toContain("Billing & Payments");
    const none = relatedCapabilities(
      repo({
        fullName: "a/dash",
        description: "A dashboard with analytics and automation",
        topics: [],
      }),
    );
    expect(none).toEqual([]);
  });

  it("does not count a deprecated capability as something HLG has", () => {
    const deprecated = CAPABILITIES.filter((c) => c.maturity === "deprecated").map(
      (c) => c.displayName,
    );
    const named = relatedCapabilities(repo({ description: "x", topics: [] })).map(
      (c) => c.name,
    );
    for (const d of deprecated) expect(named).not.toContain(d);
  });
});

describe("scoring a candidate", () => {
  it("scores exactly the five dimensions it can, and lists six as not researched", () => {
    expect(SCORED_DIMENSIONS).toHaveLength(5);
    expect(NOT_RESEARCHED).toHaveLength(6);
    expect([...SCORED_DIMENSIONS, ...NOT_RESEARCHED]).toHaveLength(11);
    expect(NOT_RESEARCHED).toEqual(
      expect.arrayContaining([
        "market_pain",
        "revenue_potential",
        "time_to_revenue",
        "competitive_pressure",
        "ai_leverage",
        "acquisition_suitability",
      ]),
    );
    const c = scoreCandidate(
      repo({ description: "Open-source invoicing and CRM" }),
      "Transformation",
      ASOF,
    );
    expect(c.totalDimensions).toBe(11);
    expect(c.scoredCount).toBeLessThanOrEqual(5);
    expect(c.notResearched.map((n) => n.key)).toEqual([...NOT_RESEARCHED]);
  });

  it("treats a missing building block as unscored, never as zero", () => {
    const c = scoreCandidate(
      repo({
        fullName: "a/x",
        description: "A plain tool with nothing HL-BOS-shaped in it at all really",
        topics: [],
      }),
      "T",
      ASOF,
    );
    expect(
      c.dimensions.find((d) => d.key === "cross_product_leverage"),
    ).toBeUndefined();
    expect(c.scoredCount).toBe(4);
  });

  it("gives every score its method and says whether it is measured or estimated", () => {
    const c = scoreCandidate(repo({ description: "Open-source invoicing" }), "T", ASOF);
    for (const d of c.dimensions) {
      expect(d.methodology.length).toBeGreaterThan(20);
      expect(["measured", "estimated"]).toContain(d.status);
    }
    expect(c.dimensions.find((d) => d.key === "evidence_quality")?.status).toBe(
      "measured",
    );
  });

  it("scores a clear licence above an unclear or copyleft one", () => {
    const sc = (license: string | null) =>
      scoreCandidate(repo({ license }), "T", ASOF).dimensions.find(
        (d) => d.key === "regulatory_risk",
      )!.score;
    expect(sc("MIT")).toBeGreaterThan(sc("AGPL-3.0"));
    expect(sc("AGPL-3.0")).toBeGreaterThanOrEqual(sc(null));
    expect(sc(null)).toBeLessThan(sc("MIT"));
  });

  it("measures evidence from what is actually known", () => {
    const rich = evidenceQuality(repo(), ASOF).score;
    const bare = evidenceQuality(
      repo({
        description: null,
        license: null,
        pushedAt: null,
        stars: 1,
        forks: 0,
        foundByCount: 1,
      }),
      ASOF,
    ).score;
    expect(rich).toBeGreaterThan(bare);
    expect(bare).toBe(0);
  });
});

describe("the advisory call", () => {
  const strong = { fit: 85, ease: 80, leverage: 100 };
  it("is always a recommendation, never a decision", () => {
    expect(
      adviceFor({ archived: false, license: "MIT", popularity: 80 }, strong)
        .authoritative,
    ).toBe(false);
  });
  it("says build only when fit, licence, a building block AND demand all hold", () => {
    expect(
      adviceFor({ archived: false, license: "MIT", popularity: 70 }, strong)
        .recommendation,
    ).toBe("build");
    expect(
      adviceFor({ archived: false, license: "MIT", popularity: 40 }, strong)
        .recommendation,
    ).toBe("watch"); // no proof of demand
    expect(
      adviceFor(
        { archived: false, license: "MIT", popularity: 70 },
        { ...strong, leverage: null },
      ).recommendation,
    ).not.toBe("build"); // nothing to build on
  });
  it("never recommends building on something archived or unlicensed", () => {
    expect(
      adviceFor({ archived: true, license: "MIT", popularity: 90 }, strong)
        .recommendation,
    ).toBe("watch");
    expect(
      adviceFor({ archived: false, license: null, popularity: 90 }, strong)
        .recommendation,
    ).toBe("watch");
    expect(
      adviceFor({ archived: false, license: "NOASSERTION", popularity: 90 }, strong)
        .recommendation,
    ).toBe("watch");
  });
  it("suggests partnering when a copyleft licence stops copying, or when an audience already exists", () => {
    expect(
      adviceFor({ archived: false, license: "AGPL-3.0", popularity: 30 }, strong)
        .recommendation,
    ).toBe("partner");
    expect(
      adviceFor(
        { archived: false, license: "MIT", popularity: 80 },
        { fit: 60, ease: 40, leverage: null },
      ).recommendation,
    ).toBe("partner");
  });
});

describe("the ranked list", () => {
  const triageOf = (areas: Record<string, TriagedRepo[]>): Triage => ({
    version: "t",
    asOf: ASOF,
    total: 0,
    flaggedNotProduct: 0,
    considered: 0,
    areas: Object.fromEntries(
      Object.entries(areas).map(([k, v]) => [
        k,
        { label: k, rankedBy: "suitability", count: v.length, top: v },
      ]),
    ),
  });

  it("leaves out 'outside core' and ranks the rest by score, best first", () => {
    const t = triageOf({
      transformation: [
        repo({
          fullName: "a/weak",
          license: null,
          stars: 1,
          description: null,
          pushedAt: null,
          foundByCount: 1,
          forks: 0,
        }),
        repo({ fullName: "a/strong" }),
      ],
      "outside-core": [repo({ fullName: "a/offstrategy", area: "outside-core" })],
    });
    const c = buildCandidates(t);
    expect(Object.keys(c)).toEqual(["transformation"]);
    expect(c["transformation"]!.map((x) => x.repo.fullName)).toEqual([
      "a/strong",
      "a/weak",
    ]);
    expect(c["transformation"]![0]!.buildScore!).toBeGreaterThan(
      c["transformation"]![1]!.buildScore!,
    );
  });

  it("returns at most the requested number per area", () => {
    const many = Array.from({ length: 12 }, (_, i) => repo({ fullName: `a/r${i}` }));
    expect(
      buildCandidates(triageOf({ transformation: many }), { perArea: 3 })[
        "transformation"
      ],
    ).toHaveLength(3);
  });
});
