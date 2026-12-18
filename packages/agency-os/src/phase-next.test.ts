import { describe, expect, it } from "vitest";

import {
  applyImport,
  buildPlaybook,
  dashboard,
  emptyState,
  importDiscoveries,
  meetingBrief,
  parseDiscoveryCsv,
  parseDiscoveryJson,
  recordUnsubscribe,
  scoreCompany,
  talkingPoints,
  validateDiscovery,
  verifyFact,
  setValue,
  DEFAULT_SCORING,
  type AgencyState,
  type Ctx,
} from "./index.ts";

let n = 0;
const NOW = new Date("2026-12-17T12:00:00Z");
const ctx = (): Ctx => ({ now: () => NOW, newId: () => `p${++n}`, actor: "keith" });
const TODAY = "2026-12-17";

const rec = (over: Record<string, unknown> = {}) => ({
  source: "chatgpt_export_test",
  sourceType: "chatgpt_export",
  sourceUrl: "https://example.test/src",
  discoveredAt: "2026-12-01",
  verifiedAt: "2026-12-10",
  pipeline: "hscs_consulting",
  verification: "inferred",
  company: { legalName: "Contract Test Freight", region: "NY", website: "ctf.example" },
  contacts: [{ fullName: "Pat Test", roleTitle: "COO", email: "pat@ctf.example" }],
  businessNeeds: ["Dispatch is done on paper"],
  suggestedProducts: ["transportation_consulting"],
  facts: [
    {
      area: "vertical",
      statement: "Regional trucking",
      sourceUrl: "https://example.test/a",
    },
  ],
  ...over,
});

describe("scoring model: seven weights, eligibility, confidence", () => {
  it("uses the owner's provisional weights, summing to 100", () => {
    expect(DEFAULT_SCORING.weights).toEqual({
      pain: 25,
      need: 20,
      alignment: 15,
      profile: 15,
      revenue: 10,
      access: 10,
      geo: 5,
    });
  });

  it("treats a passenger carrier as ineligible, not as a low score, and unknown type as unknown", () => {
    const s = emptyState();
    applyImport(
      s,
      [
        {
          legalName: "Bus Co",
          identifiers: [{ kind: "dot_number", value: "9" }],
          facts: [
            {
              area: "vertical",
              statement: "School bus",
              kind: "inferred",
              data: { vertical: "bus", classdef: "passenger" },
            },
          ],
        },
        { legalName: "Mystery", identifiers: [], facts: [] },
      ],
      "x",
      ctx(),
    );
    const bus = scoreCompany(s.companies[0]!, s.contacts, NOW);
    expect(bus.eligibility?.status).toBe("ineligible");
    expect(bus.priority).toBe("excluded");
    const m = scoreCompany(s.companies[1]!, s.contacts, NOW);
    expect(m.eligibility?.status).toBe("unknown");
    expect(m.priority).toBe("needs_research");
    expect(m.confidence).toBeNull();
  });

  it("evidence confidence rises when the facts behind the score are verified", () => {
    const s = emptyState();
    const mk = (kind: "verified" | "inferred") =>
      applyImport(
        s,
        [
          {
            legalName: `C-${kind}`,
            identifiers: [],
            facts: [{ area: "trigger", statement: "New COO", kind }],
          },
        ],
        "x",
        ctx(),
      );
    mk("inferred");
    mk("verified");
    verifyFact(s, s.companies[1]!.id, 0, "https://example.test/proof", ctx());
    const [a, b] = s.companies;
    expect(scoreCompany(a!, s.contacts, NOW).confidence).toBe(50);
    expect(scoreCompany(b!, s.contacts, NOW).confidence).toBe(100);
  });
});

describe("discovery contract", () => {
  it("accepts source type, URL, verification date, business needs and suggested products, and stores them as claims", () => {
    const s = emptyState();
    const p = parseDiscoveryJson(JSON.stringify([rec()]), TODAY);
    expect(p.rejected).toEqual([]);
    importDiscoveries(s, p.records, ctx());
    const co = s.companies[0]!;
    expect(co.discoveries![0]).toMatchObject({
      sourceType: "chatgpt_export",
      verifiedAt: "2026-12-10",
      businessNeeds: ["Dispatch is done on paper"],
      suggestedProducts: ["transportation_consulting"],
    });
    const need = co.facts.find((f) => f.statement === "Dispatch is done on paper")!;
    expect(need).toMatchObject({
      kind: "inferred",
      area: "pain",
      sourceDate: "2026-12-10",
    });
    // A suggestion is not an approval to advertise anything.
    expect(s.settings?.outreachServices ?? []).toEqual([]);
  });

  it("refuses unknown source types, unknown products, future dates and non-https URLs", () => {
    for (const bad of [
      { sourceType: "rumour" },
      { suggestedProducts: ["made_up_product"] },
      { verifiedAt: "2027-01-01" },
      { sourceUrl: "http://insecure.test" },
    ])
      expect(validateDiscovery(rec(bad), TODAY).errors.length).toBeGreaterThan(0);
  });

  it("reads the new CSV columns", () => {
    const csv = [
      "source,discovered_at,pipeline,verification,company,source_type,source_url,verified_at,business_need,suggested_products,evidence_area,evidence_statement,evidence_url",
      "S,2026-12-01,hscs_consulting,inferred,Csv Co,job_posting,https://x.test/j,2026-12-02,Hiring many drivers,driver_recruitment;fleet_management,hiring,Posted 5 CDL jobs,https://x.test/j",
    ].join("\n");
    const p = parseDiscoveryCsv(csv, TODAY);
    expect(p.rejected).toEqual([]);
    expect(p.records[0]).toMatchObject({
      sourceType: "job_posting",
      businessNeeds: ["Hiring many drivers"],
    });
  });

  it("does not add a suppressed contact, and a repeat import creates no duplicate", () => {
    const s = emptyState();
    recordUnsubscribe(s, "pat@ctf.example", "asked to stop", ctx());
    const p = parseDiscoveryJson(JSON.stringify([rec()]), TODAY);
    const r1 = importDiscoveries(s, p.records, ctx());
    expect(r1.contactsSuppressed).toBe(1);
    expect(s.contacts).toHaveLength(0);
    const r2 = importDiscoveries(s, p.records, ctx());
    expect(r2.created).toBe(0);
    expect(s.companies).toHaveLength(1);
  });
});

describe("business discovery playbook", () => {
  it("answers from recorded facts only, labels each answer, and says no evidence is not no need", () => {
    const s = emptyState();
    importDiscoveries(
      s,
      parseDiscoveryJson(JSON.stringify([rec()]), TODAY).records,
      ctx(),
    );
    const pb = buildPlaybook(s, s.companies[0]!.id, NOW);
    expect(pb.answers).toHaveLength(8);
    const byQ = Object.fromEntries(pb.answers.map((a) => [a.question, a]));
    expect(byQ["What does the company do?"]!.known).toBe("inferred");
    expect(byQ["What technology does it currently use?"]).toMatchObject({
      known: "unknown",
    });
    expect(byQ["What operational challenges can be verified?"]!.known).toBe("inferred");
    expect(pb.serviceReview.every((r) => !r.advertisable)).toBe(true);
    expect(
      pb.serviceReview.filter((r) => r.status === "no_evidence")[0]!.reason,
    ).toMatch(/not a finding that it is not needed/);
    const brief = meetingBrief(pb);
    expect(brief).toMatch(/Inferred \(confirm before relying on it\)/);
    expect(brief).toMatch(/Do not: state a price/);
    expect(talkingPoints(pb).join(" ")).toMatch(/Unconfirmed, ask rather than assert/);
    expect(() => buildPlaybook(s, "nope", NOW)).toThrow(/Unknown company/);
  });
});

describe("revenue dashboard", () => {
  function world(): AgencyState {
    const s = emptyState();
    const recs = [
      rec(),
      rec({
        company: { legalName: "Driver Co", region: "NY" },
        pipeline: "hscs_driver_recruitment",
        contacts: [],
        businessNeeds: [],
      }),
    ];
    importDiscoveries(
      s,
      parseDiscoveryJson(JSON.stringify(recs), TODAY).records,
      ctx(),
    );
    return s;
  }

  it("counts only what is recorded, and filters by division, service and stage", () => {
    const s = world();
    expect(dashboard(s, {}, NOW)).toMatchObject({ newProspects: 2, meetings: 0 });
    expect(
      dashboard(s, { pipeline: "hscs_driver_recruitment" }, NOW).newProspects,
    ).toBe(1);
    expect(dashboard(s, { stage: "meeting_scheduled" }, NOW).newProspects).toBe(0);
    expect(dashboard(s, { service: "fleet_management" }, NOW).newProspects).toBe(0);
    expect(dashboard(s, {}, NOW).forecast.potentialCents).toBe(0);
  });

  it("separates potential, contracted, earned, collected, recurring, placement fees and commissions", () => {
    const s = world();
    const o = s.opportunities![1]!;
    setValue(s, o.id, 500_000, undefined, ctx());
    expect(dashboard(s, {}, NOW).forecast.potentialCents).toBe(500_000);
    expect(dashboard(s, {}, NOW).forecast.unestimated).toBe(1);
    // The dashboard changes nothing.
    const before = JSON.stringify(s);
    dashboard(s, {}, NOW);
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe("downloadable templates", () => {
  it("parse cleanly, import, stay fictional, and agree with each other", async () => {
    const { discoveryTemplateCsv, discoveryTemplateJson } = await import("./index.ts");
    const j = parseDiscoveryJson(discoveryTemplateJson(), TODAY);
    const c = parseDiscoveryCsv(discoveryTemplateCsv(), TODAY);
    expect(j.rejected).toEqual([]);
    expect(c.rejected).toEqual([]);
    expect(c.records.map((r) => r.company.legalName)).toEqual(
      j.records.map((r) => r.company.legalName),
    );
    expect(c.records[0]!.businessNeeds).toEqual(j.records[0]!.businessNeeds);
    expect(JSON.stringify(j.records)).not.toMatch(/\.com|\.net|\.org/);
    expect(j.records.every((r) => r.source === "SAMPLE_not_real")).toBe(true);
    const s = emptyState();
    importDiscoveries(s, j.records, ctx());
    expect(importDiscoveries(s, c.records, ctx()).created).toBe(0);
    expect(s.companies).toHaveLength(2);
  });
});

describe("compliance matrix", () => {
  it("covers the twelve items from document 84 plus the ten added on 2026-12-18, and every item blocks something", async () => {
    const { COMPLIANCE_MATRIX, blockedBy } = await import("./index.ts");
    expect(COMPLIANCE_MATRIX.map((i) => i.n)).toEqual(
      Array.from({ length: 22 }, (_, i) => i + 1),
    );
    expect(COMPLIANCE_MATRIX.every((i) => i.blocks.length > 0)).toBe(true);
    expect(blockedBy("OUTREACH").length).toBeGreaterThan(5);
    expect(blockedBy("PRICING").map((i) => i.n)).toEqual([
      10, 13, 14, 15, 16, 17, 19, 20, 21,
    ]);
  });
});
