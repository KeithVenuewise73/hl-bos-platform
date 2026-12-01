import { describe, expect, it } from "vitest";
import {
  adviceForNiche,
  EMPTY_NICHES,
  COMPARABLE_MIN_FACTORS,
  dedupeSources,
  EVIDENCE_CAP,
  nicheEvidenceQuality,
  NICHE_FACTORS,
  ossCoverage,
  rankNiches,
  relatedCapabilitiesForText,
  scoreNiche,
  validateNiches,
  type CorpusRepo,
  type Niche,
  type NicheData,
} from "./niches";
import { NICHES } from "./niche-data";
import type { FactorResearch } from "./research";

const src = [{ title: "A page", url: "https://example.com/a", supports: "x" }];
const f = (o: Partial<FactorResearch> = {}): FactorResearch => ({
  rating: 4,
  confidence: "medium",
  summary: "A reasonable explanation of the rating in plain words.",
  sources: src,
  ...o,
});
const niche = (o: Partial<Niche> = {}): Niche => ({
  key: "barber_booking",
  area: "service-business-os",
  label: "Independent barbershops: booking and no-show recovery",
  buyer: "independent barbershop owners",
  productConcept:
    "HLG could build a booking page with deposits and automatic no-show follow-up.",
  gap: "Incumbents charge per chair and ignore one-person shops.",
  compliance: "Card payments need a processor; none found otherwise.",
  ossKeywords: ["booking", "appointment", "scheduler"],
  painEvidence: [
    {
      claim: "Owners complain of per-chair price rises on the main booking app.",
      url: "https://one.example.com/t1",
      type: "price_change",
    },
    {
      claim: "A forum thread asks for a booking tool for one-chair shops.",
      url: "https://two.example.org/t2",
      type: "unanswered_request",
    },
    {
      claim: "A trade report says no-shows cost small shops real money each week.",
      url: "https://three.example.net/r",
      type: "survey_or_report",
    },
  ],
  factors: {
    market_pain: f(),
    revenue_potential: f({
      observedPrices: [
        {
          vendor: "V",
          plan: "P",
          price: "$30",
          unit: "per month",
          url: "https://example.com/p",
        },
      ],
    }),
    competitive_pressure: f({
      competitors: [{ name: "C", url: "https://example.com/c", note: "big" }],
    }),
    ai_leverage: f({ rating: 3 }),
    strategic_fit: f({ basis: "judgement", confidence: "low", sources: [], rating: 5 }),
    regulatory_risk: f({ rating: 4 }),
    time_to_revenue: f({
      basis: "judgement",
      confidence: "low",
      sources: [],
      rating: 4,
    }),
    implementation_difficulty: f({
      basis: "judgement",
      confidence: "low",
      sources: [],
      rating: 4,
    }),
  },
  ...o,
});
const data = (...n: Niche[]): NicheData => ({
  researchedOn: "2026-12-01",
  niches: n,
  limitations: [],
  spotChecks: [],
});

describe("validateNiches — keeps unevidenced niches out", () => {
  it("accepts a well-formed niche", () => {
    expect(validateNiches(data(niche()))).toEqual([]);
  });
  it("needs 3 pieces of pain evidence from 2 different sites", () => {
    expect(
      validateNiches(
        data(niche({ painEvidence: niche().painEvidence.slice(0, 2) })),
      ).join(" "),
    ).toContain("at least 3");
    const oneSite = niche().painEvidence.map((p, i) => ({
      ...p,
      url: `https://one.example.com/${i}`,
    }));
    expect(validateNiches(data(niche({ painEvidence: oneSite }))).join(" ")).toContain(
      "at least 2 sites",
    );
  });
  it("rejects unknown pain types, non-https links and empty claims", () => {
    const bad = niche();
    bad.painEvidence[0] = {
      claim: "short",
      url: "http://x.com",
      type: "rumour" as never,
    };
    const out = validateNiches(data(bad)).join(" ");
    expect(out).toContain("unknown pain type");
    expect(out).toContain("not an https link");
    expect(out).toContain("no claim");
  });
  it("needs a source, a price and a competitor for the factors that require them", () => {
    expect(
      validateNiches(
        data(
          niche({ factors: { ...niche().factors, market_pain: f({ sources: [] }) } }),
        ),
      ).join(" "),
    ).toContain("NO source");
    expect(
      validateNiches(
        data(
          niche({
            factors: {
              ...niche().factors,
              revenue_potential: f({ observedPrices: [] }),
            },
          }),
        ),
      ).join(" "),
    ).toContain("observed price");
    expect(
      validateNiches(
        data(
          niche({
            factors: {
              ...niche().factors,
              competitive_pressure: f({ competitors: [] }),
            },
          }),
        ),
      ).join(" "),
    ).toContain("naming any competitor");
  });
  it("lets only the three judgement factors be unsourced, and only at low confidence", () => {
    expect(
      validateNiches(
        data(
          niche({
            factors: {
              ...niche().factors,
              ai_leverage: f({ basis: "judgement", confidence: "low", sources: [] }),
            },
          }),
        ),
      ).join(" "),
    ).toContain("may be judgements");
    expect(
      validateNiches(
        data(
          niche({
            factors: {
              ...niche().factors,
              time_to_revenue: f({
                basis: "judgement",
                confidence: "medium",
                sources: [],
              }),
            },
          }),
        ),
      ).join(" "),
    ).toContain("low confidence");
  });
  it("lets a null rating stand without a source", () => {
    expect(
      validateNiches(
        data(
          niche({
            factors: {
              ...niche().factors,
              ai_leverage: f({ rating: null, sources: [] }),
            },
          }),
        ),
      ),
    ).toEqual([]);
  });
  it("rejects duplicate keys and the wrong number of open-source keywords", () => {
    expect(validateNiches(data(niche(), niche())).join(" ")).toContain("duplicate key");
    expect(validateNiches(data(niche({ ossKeywords: ["a"] }))).join(" ")).toContain(
      "3-6 open-source keywords",
    );
  });
  it("THE COMMITTED NICHES PASS (and the empty set is valid)", () => {
    expect(validateNiches(EMPTY_NICHES)).toEqual([]);
    expect(validateNiches(NICHES)).toEqual([]);
  });
});

describe("scoring a niche", () => {
  it("scores 10 of 11 factors: acquisition is never scored, there is no existing project", () => {
    const s = scoreNiche(niche());
    expect(s.totalDimensions).toBe(11);
    expect(s.notScored.map((n) => n.key)).toContain("acquisition_suitability");
    expect(s.scoredCount).toBeLessThanOrEqual(10);
    expect(
      s.dimensions.every((d) => d.status === "estimated" || d.status === "measured"),
    ).toBe(true);
  });
  it("leaves a not-found factor unscored instead of counting it as zero", () => {
    const s = scoreNiche(
      niche({
        factors: { ...niche().factors, ai_leverage: f({ rating: null, sources: [] }) },
      }),
    );
    expect(s.dimensions.find((d) => d.key === "ai_leverage")).toBeUndefined();
    expect(s.notScored.map((n) => n.key)).toContain("ai_leverage");
  });
  it("labels judgements and caps confidence at medium", () => {
    const s = scoreNiche(
      niche({
        factors: { ...niche().factors, market_pain: f({ confidence: "high" }) },
      }),
    );
    expect(s.dimensions.find((d) => d.key === "time_to_revenue")!.judgement).toBe(true);
    expect(s.dimensions.find((d) => d.key === "market_pain")!.confidence).toBe(
      "medium",
    );
  });
  it("finds HL-BOS building blocks from the concept's own words", () => {
    expect(
      relatedCapabilitiesForText("online booking and appointment reminders").map(
        (c) => c.name,
      ),
    ).toContain("Scheduling");
    expect(relatedCapabilitiesForText("a dashboard with analytics")).toEqual([]);
  });
  it("caps evidence below a perfect mark, because most of it is written by competing vendors", () => {
    const rich = niche({
      painEvidence: [1, 2, 3, 4, 5].map((i) => ({
        claim: "A real complaint about the incumbent here.",
        url: `https://site${i}.example.com/x`,
        type: i % 2 ? "complaint" : "price_change",
      })),
    });
    expect(nicheEvidenceQuality(rich).score).toBe(EVIDENCE_CAP);
    expect(nicheEvidenceQuality(rich).basis).toContain("capped");
  });
  it("measures evidence from what is actually there", () => {
    expect(nicheEvidenceQuality(niche()).score).toBeGreaterThan(
      nicheEvidenceQuality(niche({ painEvidence: niche().painEvidence.slice(0, 1) }))
        .score,
    );
  });
});

describe("sources are listed once each", () => {
  it("merges a link used as both a price source and a competitor", () => {
    const out = dedupeSources([
      { title: "A", url: "https://example.com/a", supports: "observed price: $10" },
      { title: "A", url: "https://example.com/a", supports: "competitor: big" },
      { title: "B", url: "https://example.com/b", supports: "x" },
    ]);
    expect(out.map((x) => x.url)).toEqual([
      "https://example.com/a",
      "https://example.com/b",
    ]);
    expect(out[0]!.supports).toContain("observed price");
    expect(out[0]!.supports).toContain("competitor");
  });
  it("leaves no duplicate link on any real scored niche", () => {
    for (const n of NICHES.niches) {
      for (const d of scoreNiche(n).dimensions) {
        const urls = d.sources.map((x) => x.url);
        expect(new Set(urls).size).toBe(urls.length);
      }
    }
  });
});

describe("the advice for a niche (thresholds fixed in advance)", () => {
  const strong = {
    pain: 70,
    revenue: 70,
    competition: 70,
    regulatory: 70,
    fit: 90,
    ease: 70,
  };
  it("says build only when pain, revenue, an open field and ease all hold", () => {
    expect(adviceForNiche(strong).recommendation).toBe("build");
    expect(adviceForNiche({ ...strong, ease: 30 }).recommendation).toBe("watch");
  });
  it("says partner when the pain is real and paid for but the segment is crowded", () => {
    expect(adviceForNiche({ ...strong, competition: 10 }).recommendation).toBe(
      "partner",
    );
  });
  it("says watch for heavy legal exposure, poor fit, or weak pain or prices", () => {
    expect(adviceForNiche({ ...strong, regulatory: 10 }).rationale).toContain(
      "legal exposure",
    );
    expect(adviceForNiche({ ...strong, fit: 10 }).rationale).toContain("outside HLG");
    expect(adviceForNiche({ ...strong, pain: 30 }).recommendation).toBe("watch");
    expect(adviceForNiche({ ...strong, revenue: 30 }).recommendation).toBe("watch");
  });
  it("never counts an unrated factor against a niche", () => {
    expect(
      adviceForNiche({ ...strong, regulatory: null, ease: null }).recommendation,
    ).toBe("build");
  });
  it("is always a recommendation, never a decision", () => {
    expect(adviceForNiche(strong).authoritative).toBe(false);
  });
});

describe("open-source coverage from the discovery corpus", () => {
  const corpus: CorpusRepo[] = [
    {
      fullName: "a/booking-kit",
      url: "https://github.com/a/booking-kit",
      description: "Open-source appointment booking and scheduler",
      topics: ["booking"],
      license: "MIT",
      stars: 900,
    },
    {
      fullName: "b/forms",
      url: "https://github.com/b/forms",
      description: "A popular library for building forms and invoice screens",
      topics: [],
      license: "MIT",
      stars: 90000,
    },
    {
      fullName: "c/unrelated",
      url: "https://github.com/c/unrelated",
      description: "A video codec",
      topics: [],
      license: "MIT",
      stars: 99999,
    },
  ];
  it("needs real evidence: one generic word never makes a repository related", () => {
    // b/forms mentions "invoice" and "forms" but is only one word-match of a phrase list
    const c = ossCoverage(["invoice", "form builder", "calendar"], corpus);
    expect(c.total).toBe(0);
  });
  it("counts a phrase plus another match, and ranks by points before stars", () => {
    const c = ossCoverage(["appointment booking", "scheduler", "invoice"], corpus);
    expect(c.total).toBe(1);
    expect(c.top[0]!.fullName).toBe("a/booking-kit");
    expect(c.top[0]!.points).toBe(3);
    expect(c.top[0]!.hits).toBe(2);
  });
  it("matches whole words and whole phrases only", () => {
    expect(ossCoverage(["book", "schedul", "appoint"], corpus).total).toBe(0);
    // "booking appointment" is the wrong order, so only "scheduler" (1 point) matches: not enough.
    expect(
      ossCoverage(["booking appointment", "scheduler", "invoice engine"], corpus).total,
    ).toBe(0);
  });
  it("returns nothing for no keywords, and agrees with a precomputed index", () => {
    expect(ossCoverage([], corpus)).toEqual({ total: 0, top: [] });
    const indexed = corpus.map((r) => {
      const hay = [r.fullName, r.description ?? "", ...r.topics]
        .join(" ")
        .toLowerCase()
        .replace(/[_/\\-]+/g, " ");
      return { ...r, hay, tokens: new Set(hay.split(/[^a-z0-9]+/).filter(Boolean)) };
    });
    const kws = ["appointment booking", "scheduler", "invoice"];
    expect(ossCoverage(kws, indexed)).toEqual(ossCoverage(kws, corpus));
  });
});

describe("ranking", () => {
  it("ranks a niche with too few scored factors after the rest, whatever its score", () => {
    const thin = niche({
      key: "thin",
      factors: {
        ...niche().factors,
        ai_leverage: f({ rating: null, sources: [] }),
        regulatory_risk: f({ rating: null, sources: [] }),
        competitive_pressure: f({
          rating: 5,
          competitors: [{ name: "C", url: "https://example.com/c", note: "n" }],
        }),
        market_pain: f({ rating: 5 }),
      },
    });
    const solid = niche({
      key: "solid",
      factors: { ...niche().factors, market_pain: f({ rating: 3 }) },
    });
    const r = rankNiches(data(thin, solid));
    expect(r.find((x) => x.niche.key === "thin")!.scoredCount).toBeLessThan(
      COMPARABLE_MIN_FACTORS,
    );
    expect(r.find((x) => x.niche.key === "thin")!.comparable).toBe(false);
    expect(r.map((x) => x.niche.key)).toEqual(["solid", "thin"]);
  });
  it("ranks the stronger niche first and covers every factor key", () => {
    expect(NICHE_FACTORS).toHaveLength(8);
    const weak = niche({
      key: "weak",
      factors: {
        ...niche().factors,
        market_pain: f({ rating: 1 }),
        revenue_potential: f({
          rating: 1,
          observedPrices: [
            {
              vendor: "V",
              plan: "P",
              price: "$1",
              unit: "m",
              url: "https://example.com/p",
            },
          ],
        }),
      },
    });
    const r = rankNiches(data(weak, niche()));
    expect(r.map((x) => x.niche.key)).toEqual(["barber_booking", "weak"]);
  });
});
