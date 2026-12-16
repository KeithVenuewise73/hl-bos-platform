import { describe, expect, it } from "vitest";
import {
  planImport,
  runScenario,
  scoreOpportunity,
  summarize,
  fingerprint,
  SEED_LEADS,
  OpportunityRecordSchema,
  CONSULTING_STAGES,
  APPLICATION_STAGES,
  type Preferences,
  type OpportunityRecord,
} from "./index.ts";

const WS = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const ctx = {
  workspaceId: WS,
  knownFingerprints: new Set<string>(),
  knownExternalIds: new Set<string>(),
};
const good = {
  external_source_id: "a1",
  employer: "Acme",
  title: "Logistics Expert",
  category: "ai_expert_contract",
  comp_min: 60,
  comp_max: 90,
  comp_unit: "hourly",
};
const req = (records: unknown[]) => ({ batch: { source: "test" }, records });
const prefs: Preferences = {
  experienceKeywords: ["logistics", "warehouse", "fleet safety"],
  minHourly: 40,
  targetHourlyLow: 75,
  targetHourlyHigh: 150,
  minAnnual: 100000,
  targetAnnualLow: 130000,
  targetAnnualHigh: 200000,
  homeRegionKeywords: ["buffalo", "ny"],
  confirmedCredentials: [],
  excludedEmployers: ["Buffalo Biodiesel"],
};
const rec = (o: object): OpportunityRecord =>
  OpportunityRecordSchema.parse({ ...good, ...o });
const now = new Date("2026-12-16T12:00:00Z");

describe("ingestion", () => {
  it("accepts a valid record and rejects invalid ones individually", () => {
    const r = planImport(
      req([
        good,
        { ...good, external_source_id: "a2", title: "" },
        { ...good, external_source_id: "a3", extra: 1 },
        { ...good, external_source_id: "a4", comp_min: 9, comp_max: 1 },
      ]),
      ctx,
    );
    expect(r.ok && r.plan.counts).toEqual({ accepted: 1, duplicate: 0, rejected: 3 });
  });
  it("rejects a malformed envelope", () => {
    expect(planImport({ records: [] }, ctx).ok).toBe(false);
  });
  it("rejects a record naming a different workspace", () => {
    const r = planImport(req([{ ...good, workspace_id: OTHER }]), ctx);
    expect(r.ok && r.plan.preview[0]).toMatchObject({ status: "rejected" });
  });
  it("detects duplicates by external id, fingerprint and within the batch", () => {
    const first = planImport(req([good]), ctx);
    if (!first.ok || first.plan.preview[0]!.status !== "accepted")
      throw new Error("setup");
    const fp = first.plan.preview[0]!.fingerprint;
    const again = planImport(
      req([
        good,
        { ...good, external_source_id: "zz", employer: "ACME, Inc." },
        { ...good, external_source_id: "new", employer: "Other" },
        { ...good, external_source_id: "new", employer: "Other2" },
      ]),
      { ...ctx, knownExternalIds: new Set(["a1"]), knownFingerprints: new Set([fp]) },
    );
    expect(again.ok && again.plan.preview.map((p) => p.status)).toEqual([
      "duplicate",
      "duplicate",
      "accepted",
      "duplicate",
    ]);
  });
  it("a different location is a materially different opportunity", () => {
    expect(fingerprint({ ...good, work_mode: "onsite", location: "Buffalo" })).not.toBe(
      fingerprint({ ...good, work_mode: "onsite", location: "Dallas" }),
    );
  });
  it("maps the legacy WNY scan format, always unverified", () => {
    const r = planImport(
      req([
        {
          title: "Director of Operations",
          employer: "Acme Foods",
          location: "Buffalo, NY",
          base: "Buffalo",
          mode: "Onsite",
          relocation: false,
          source: "Indeed",
          low: "110,000",
          high: 135000,
          comp: "$110-135k",
          requirements: "10 years ops; P&L",
          gaps: "",
          notes: "n",
        },
      ]),
      ctx,
    );
    expect(r.ok && r.plan.preview[0]).toMatchObject({
      status: "accepted",
      record: {
        comp_unit: "annual",
        comp_min: 110000,
        verification_status: "unverified",
        work_mode: "onsite",
        category: "employment",
      },
    });
  });
});

describe("scoring", () => {
  it("is transparent: weights sum to 100 and unknowns are listed, not invented", () => {
    const s = scoreOpportunity(rec({}), prefs, { now });
    expect(s.components.reduce((a, c) => a + c.weight, 0)).toBe(100);
    expect(s.unknowns).toEqual(
      expect.arrayContaining(["eligibility", "geography", "schedule"]),
    );
    expect(s.confidence).toBeLessThan(1);
  });
  it("a verified, well-paid, eligible, local fit scores high", () => {
    const s = scoreOpportunity(
      rec({
        title: "Logistics warehouse fleet safety expert",
        description: "logistics",
        comp_min: 100,
        comp_max: 160,
        qualification_gaps: [],
        work_mode: "remote",
        new_york_eligible: "yes",
        verification_status: "verified",
        posted_at: "2026-12-15",
        estimated_hours: 20,
      }),
      { ...prefs, maxWeeklyHours: 30 },
      { now },
    );
    expect(s.band).toBe("exceptional");
  });
  it.each([
    ["relocation", { relocation_required: true }],
    ["NY residents", { new_york_eligible: "no" }],
    ["credential", { required_credentials: ["RN"] }],
    ["expired", { verification_status: "expired" }],
    ["fraud", { verification_status: "fraudulent" }],
    ["deadline", { deadline: "2026-12-01" }],
    ["excluded employer", { employer: "Buffalo Biodiesel" }],
  ])("hard disqualifier overrides score: %s", (_n, o) => {
    const s = scoreOpportunity(
      rec({
        comp_min: 150,
        comp_max: 200,
        qualification_gaps: [],
        verification_status: "verified",
        ...o,
      }),
      prefs,
      { now },
    );
    expect(s.band).toBe("disqualified");
    expect(s.disqualifiers.length).toBeGreaterThan(0);
  });
  it("previously rejected identical opportunity is disqualified", () => {
    const r = rec({}),
      fp = fingerprint(r);
    expect(
      scoreOpportunity(r, prefs, {
        now,
        fingerprint: fp,
        previouslyRejectedFingerprints: new Set([fp]),
      }).band,
    ).toBe("disqualified");
  });
  it("below-minimum pay scores low on compensation", () => {
    const s = scoreOpportunity(rec({ comp_min: 20, comp_max: 25 }), prefs, { now });
    expect(
      s.components.find((c) => c.component === "compensation")!.score,
    ).toBeLessThan(40);
  });
});

describe("revenue", () => {
  const rows = [
    {
      id: "1",
      stream: "expert",
      status: "projected",
      amountCents: 30000,
      date: "2026-12-16",
    },
    {
      id: "2",
      stream: "ai",
      status: "contracted",
      amountCents: 100000,
      date: "2026-12-01",
    },
    {
      id: "3",
      stream: "ai",
      status: "invoiced",
      amountCents: 50000,
      hours: 5,
      date: "2026-12-01",
    },
    {
      id: "4",
      stream: "ai",
      status: "received",
      amountCents: 20000,
      hours: 2,
      date: "2026-12-01",
    },
  ] as const;
  it("never mixes potential with earned or received", () => {
    const s = summarize(rows);
    expect(s).toMatchObject({
      potentialCents: 30000,
      contractedCents: 100000,
      earnedCents: 70000,
      outstandingCents: 50000,
      receivedCents: 20000,
      billableHours: 7,
      avgRealizedHourlyCents: 10000,
    });
  });
});

describe("scenario", () => {
  it("reproduces the Keith example: $144,000 + $14,400 = $158,400", () => {
    const r = runScenario({
      hourlyRate: 100,
      weeklyHours: 30,
      workingWeeks: 48,
      contracts: 1,
      consultsPerMonth: 4,
      consultRate: 300,
      consultHours: 1,
      placementsPerYear: 0,
      commissionPerPlacement: 0,
      salary: 0,
      expensesAnnual: 0,
      taxReservePct: 0,
    });
    expect(r.contractAnnual).toBe(144000);
    expect(r.consultAnnual).toBe(14400);
    expect(r.grossAnnual).toBe(158400);
  });
});

describe("seed and vocabularies", () => {
  it("has 23 application and 15 consulting stages", () => {
    expect(APPLICATION_STAGES).toHaveLength(23);
    expect(CONSULTING_STAGES).toHaveLength(15);
  });
  it("no seed lead is verified, has a link, or counts GLG as earned", () => {
    for (const l of SEED_LEADS) {
      expect(["requires_verification", "historical_closed"]).toContain(l.verification);
      expect(JSON.stringify(l)).not.toMatch(/https?:/);
    }
    const glg = SEED_LEADS.find((l) => l.platform === "GLG")!;
    expect(glg.stage).toBe("screening_questions_received");
    expect(glg.notes).toMatch(/NOT booked; no revenue earned/);
    expect(glg.consulting!.complianceNotes).toMatch(
      /Do not consult about current employers/,
    );
    expect(glg.consulting!.topics).toHaveLength(4);
    expect(glg.potentialRevenueCents).toEqual({ min: 15000, max: 30000 });
    expect(SEED_LEADS.filter((l) => l.user === "michelle")).toHaveLength(9);
    expect(
      SEED_LEADS.find((l) => l.title.includes("Dashcam"))!.doNotRecommendAgain,
    ).toBe(true);
  });
});

import { csvToRecords, compText, money } from "./index.ts";
describe("csv import", () => {
  it("parses quotes, lists and numbers, omitting empty cells", () => {
    const r = csvToRecords(
      'external_source_id,employer,title,category,comp_min,comp_unit,qualification_gaps,description\r\nc1,"Acme, Inc.",Expert,ai_expert_contract,"$60",hourly,a;b,"line1\nline ""2"""\r\nc2,B,T,employment,,,,\r\n',
    );
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({
      employer: "Acme, Inc.",
      comp_min: 60,
      qualification_gaps: ["a", "b"],
      description: 'line1\nline "2"',
    });
    expect(r[1]).toEqual({
      external_source_id: "c2",
      employer: "B",
      title: "T",
      category: "employment",
    });
  });
  it("flows through the same validation and dedupe as JSON", () => {
    const rows = csvToRecords(
      "external_source_id,employer,title,category\nz1,A,B,employment\nz2,,B,employment\n",
    );
    const r = planImport({ batch: { source: "csv" }, records: rows }, ctx);
    expect(r.ok && r.plan.counts).toEqual({ accepted: 1, duplicate: 0, rejected: 1 });
  });
});
describe("display helpers", () => {
  it("formats compensation and money", () => {
    expect(compText(60, 90, "hourly")).toBe("$60-$90/hour".replace("-", "\u2013"));
    expect(compText(null, null, "unknown")).toBe("Compensation not stated");
    expect(money(30000)).toBe("$300");
  });
});
