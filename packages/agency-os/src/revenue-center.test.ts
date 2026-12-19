import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  AnthropicProvider,
  GmailRestGateway,
  NoMailbox,
  SERVICES,
  acceptProposal,
  addContact,
  addEvidence,
  advertisable,
  allowedServices,
  applyImport,
  approveProposal,
  blockedServiceNames,
  budgetOf,
  buildProposal,
  checkDraft,
  claimCompany,
  collectWebsite,
  composeOutreach,
  composeWithAi,
  createDraft,
  createOpportunity,
  decideDraft,
  emptyState,
  extractJson,
  forecast,
  importDiscoveries,
  logReply,
  markProposalSent,
  EMAIL_OUTREACH_ITEMS,
  markSent,
  moveStage,
  parseDiscoveryCsv,
  parseDiscoveryJson,
  rankContacts,
  recommend,
  recordRevenue,
  recordUnsubscribe,
  researchChecklist,
  runAi,
  runResearch,
  scoreAll,
  setValue,
  toRfc822,
  usageToday,
  validateAiRecommendations,
  validateDiscovery,
  verifyFact,
  type AgencyState,
  type AiProvider,
  type Ctx,
} from "./index.ts";

let n = 0;
const clock = { t: Date.parse("2026-12-17T12:00:00Z") };
const ctx = (actor = "keith"): Ctx => ({
  now: () => new Date(clock.t),
  newId: () => `r${++n}`,
  actor,
});
const NOW = () => new Date(clock.t);
const TODAY = "2026-12-17";
const SAMPLES = new URL("../../../docs/agency-os/samples/", import.meta.url);

/** A company with only census-style facts: well matched, but no buying signal and little evidence. */
function thin(s: AgencyState): string {
  applyImport(
    s,
    [
      {
        legalName: "Thin Co",
        region: "NY",
        identifiers: [{ kind: "dot_number", value: "2" }],
        facts: [
          {
            area: "vertical",
            statement: "Trucking",
            kind: "inferred",
            data: { vertical: "trucking" },
          },
          {
            area: "fleet",
            statement: "40 power units (census)",
            kind: "inferred",
            data: { powerUnits: 40 },
          },
        ],
      },
    ],
    "test",
    ctx(),
  );
  return s.companies.find((c) => c.legalName === "Thin Co")!.id;
}

function world(): { s: AgencyState; co: string; ct: string } {
  const s = emptyState();
  applyImport(
    s,
    [
      {
        legalName: "Test Freight LLC",
        region: "NY",
        website: "testfreight.example",
        identifiers: [{ kind: "dot_number", value: "1" }],
        contact: {
          fullName: "Pat Test",
          roleTitle: "Owner",
          email: "pat@testfreight.example",
        },
        facts: [
          {
            area: "vertical",
            statement: "Trucking",
            kind: "inferred",
            data: { vertical: "trucking" },
          },
          {
            area: "fleet",
            statement: "40 power units (census)",
            kind: "inferred",
            data: { powerUnits: 40 },
          },
          {
            area: "trigger",
            statement: "New operations director started",
            kind: "inferred",
          },
          {
            area: "pain",
            statement: "Drivers still fill in paper inspection forms",
            kind: "inferred",
          },
        ],
      },
    ],
    "test",
    ctx(),
  );
  return { s, co: s.companies[0]!.id, ct: s.contacts[0]!.id };
}

const fakeProvider = (text: string, calls: { n: number } = { n: 0 }): AiProvider => ({
  name: "fake",
  complete: () => {
    calls.n++;
    return Promise.resolve({ text, inputTokens: 1000, outputTokens: 500 });
  },
});
const aiOn = (s: AgencyState, over: Record<string, unknown> = {}) => {
  s.settings = {
    ...s.settings,
    ai: { enabled: true, inputCentsPerMTok: 100, outputCentsPerMTok: 500, ...over },
  };
};

describe("H13 pipeline, revenue and forecast", () => {
  it("opens one opportunity per company, pipeline and service, and refuses professional work", () => {
    const { s, co } = world();
    createOpportunity(
      s,
      { companyId: co, pipeline: "hscs_consulting", service: "hscs_assessment" },
      ctx(),
    );
    createOpportunity(
      s,
      {
        companyId: co,
        pipeline: "hscs_driver_recruitment",
        service: "driver_recruitment",
      },
      ctx(),
    );
    expect(s.opportunities).toHaveLength(2);
    expect(() =>
      createOpportunity(
        s,
        { companyId: co, pipeline: "hscs_consulting", service: "hscs_assessment" },
        ctx(),
      ),
    ).toThrow(/already has an open/);
    expect(() =>
      createOpportunity(s, { companyId: co, pipeline: "professional_1099" }, ctx()),
    ).toThrow(/Professional Revenue Center/);
  });

  it("gates the stages on evidence, real contact, and contracted revenue", () => {
    const { s, co, ct } = world();
    const id = createOpportunity(
      s,
      { companyId: co, pipeline: "hscs_consulting" },
      ctx(),
    );
    expect(() => moveStage(s, id, "qualified", ctx())).toThrow(/Score this company/);
    scoreAll(s, NOW());
    moveStage(s, id, "qualified", ctx());
    // A thin record cannot be approved for outreach, however well it matches...
    const t = thin(s);
    const tid = createOpportunity(
      s,
      { companyId: t, pipeline: "hscs_consulting" },
      ctx(),
    );
    scoreAll(s, NOW());
    expect(() => moveStage(s, tid, "outreach_approved", ctx())).toThrow(
      /not been researched enough/,
    );
    // ...a researched one can.
    moveStage(s, id, "outreach_approved", ctx());
    expect(() => moveStage(s, id, "contacted", ctx())).toThrow(/Nothing has been sent/);
    claimCompany(s, co, "hscs_consulting", ctx());
    const d = createDraft(s, { companyId: co, contactId: ct }, ctx());
    s.settings = {
      ...s.settings,
      postalAddress: "1 Test Way",
      legalCleared: EMAIL_OUTREACH_ITEMS,
    };
    decideDraft(s, d, true, ctx());
    markSent(s, d, undefined, ctx());
    moveStage(s, id, "contacted", ctx());
    logReply(s, co, "interested", ctx());
    expect(s.opportunities![0]!.stage).toBe("responded");
    expect(() => moveStage(s, id, "closed_won", ctx())).toThrow(/contracted revenue/);
    expect(() => moveStage(s, id, "closed_lost", ctx())).toThrow(/why it was lost/);
    moveStage(s, id, "closed_lost", ctx(), "chose another firm");
    expect(() => moveStage(s, id, "negotiation", ctx())).toThrow(/nurture/);
    moveStage(s, id, "nurture", ctx());
  });

  it("an override with a reason lets a person approve outreach for a thin record", () => {
    const { s } = world();
    const co = thin(s);
    const id = createOpportunity(
      s,
      { companyId: co, pipeline: "hscs_consulting" },
      ctx(),
    );
    scoreAll(s, NOW());
    expect(() => moveStage(s, id, "outreach_approved", ctx())).toThrow();
    s.scores.find((x) => x.companyId === co)!.override = {
      priority: "medium",
      reason: "met at an event",
      by: "keith",
      at: "x",
    };
    moveStage(s, id, "outreach_approved", ctx());
  });

  it("keeps potential, weighted, contracted, earned and received separate, and never values an unestimated deal at zero", () => {
    const { s, co } = world();
    const a = createOpportunity(
      s,
      { companyId: co, pipeline: "hscs_consulting", service: "a" },
      ctx(),
    );
    const b = createOpportunity(
      s,
      { companyId: co, pipeline: "hscs_driver_recruitment", service: "b" },
      ctx(),
    );
    createOpportunity(
      s,
      { companyId: co, pipeline: "herman_legacy_digital", service: "c" },
      ctx(),
    );
    setValue(s, a, 1_000_000, undefined, ctx());
    setValue(s, b, 500_000, 0.5, ctx());
    let f = forecast(s);
    expect(f).toMatchObject({
      potentialCents: 1_500_000,
      // deal "a" has no probability set, so the Discovered default (5%) applies: 5% of $10,000 = $500
      weightedCents: 50_000 + 250_000,
      unestimated: 1,
      openOpportunities: 3,
      contractedCents: 0,
      earnedCents: 0,
      receivedCents: 0,
    });
    recordRevenue(
      s,
      {
        opportunityId: a,
        kind: "contracted",
        billing: "retainer",
        amountCents: 200_000,
        platform: "agency_os",
        ref: "AGR-1",
      },
      ctx(),
    );
    recordRevenue(
      s,
      {
        opportunityId: b,
        kind: "contracted",
        billing: "placement_fee",
        amountCents: 150_000,
        platform: "driver_recruitment",
        ref: "PLC-77",
      },
      ctx(),
    );
    moveStage(s, a, "closed_won", ctx());
    recordRevenue(
      s,
      {
        opportunityId: a,
        kind: "earned",
        billing: "retainer",
        amountCents: 200_000,
        platform: "agency_os",
        ref: "INV-1",
      },
      ctx(),
    );
    recordRevenue(
      s,
      {
        opportunityId: a,
        kind: "received",
        billing: "retainer",
        amountCents: 200_000,
        platform: "agency_os",
        ref: "PAY-1",
      },
      ctx(),
    );
    f = forecast(s);
    expect(f).toMatchObject({
      contractedCents: 350_000,
      earnedCents: 200_000,
      receivedCents: 200_000,
      mrrCents: 200_000,
      openOpportunities: 2,
    });
  });

  it("a reference is recognised once per stage across platforms; bad input is refused", () => {
    const { s, co } = world();
    const a = createOpportunity(
      s,
      { companyId: co, pipeline: "hscs_driver_recruitment" },
      ctx(),
    );
    const rec = (platform: string, ref: string, amountCents = 100) =>
      recordRevenue(
        s,
        {
          opportunityId: a,
          kind: "received",
          billing: "placement_fee",
          amountCents,
          platform,
          ref,
        },
        ctx(),
      );
    rec("driver_recruitment", "PLC-1");
    expect(() => rec("agency_os", "plc-1")).toThrow(/already been recognised/);
    expect(() => rec("quickbooks", "X1")).toThrow(/Unknown platform/);
    expect(() => rec("agency_os", "X2", 0)).toThrow(/positive/);
    expect(() => rec("agency_os", "<script>")).toThrow(/reference/);
    expect(s.revenue).toHaveLength(1);
  });
});

describe("H14 discovery import", () => {
  it("validates the shipped sample files, keeps source, date, claim, evidence and pipeline, and never auto-verifies", () => {
    const json = parseDiscoveryJson(
      readFileSync(new URL("discovery-sample.json", SAMPLES), "utf8"),
      TODAY,
    );
    const csv = parseDiscoveryCsv(
      readFileSync(new URL("discovery-sample.csv", SAMPLES), "utf8"),
      TODAY,
    );
    expect(json.rejected).toEqual([]);
    expect(csv.rejected).toEqual([]);
    expect(json.records).toHaveLength(2);
    expect(csv.records).toHaveLength(2);
    expect(csv.records[0]!.facts).toHaveLength(2);
    const s = emptyState();
    const r = importDiscoveries(s, json.records, ctx());
    expect(r).toMatchObject({ created: 2, opportunitiesCreated: 2 });
    const haulers = s.companies.find((c) => c.legalName.startsWith("Sample Haulers"))!;
    expect(haulers.discoveries).toEqual([
      {
        source: "SAMPLE_not_real",
        discoveredAt: "2026-12-02",
        claimedVerification: "verified",
        pipeline: "hscs_driver_recruitment",
        sourceType: "other",
      },
    ]);
    expect(haulers.facts[0]).toMatchObject({
      kind: "inferred",
      claimed: "verified",
      source: "SAMPLE_not_real",
      sourceDate: "2026-12-02",
    });
    // The same discoveries from another file add nothing new: one company, one opportunity each.
    const again = importDiscoveries(s, csv.records, ctx());
    expect(again.created).toBe(0);
    expect(s.companies).toHaveLength(2);
    expect(s.opportunities).toHaveLength(2);
    // One company can hold opportunities in two pipelines.
    importDiscoveries(
      s,
      [{ ...json.records[0]!, pipeline: "hscs_driver_recruitment" }],
      ctx(),
    );
    expect(s.opportunities).toHaveLength(3);
    expect(s.companies).toHaveLength(2);
  });

  it("rejects records that are incomplete, from the future, claim verification without evidence, or use the wrong pipeline", () => {
    const good = (
      JSON.parse(readFileSync(new URL("discovery-sample.json", SAMPLES), "utf8")) as {
        records: Record<string, unknown>[];
      }
    ).records[0]!;
    const bad = (patch: Record<string, unknown>) =>
      validateDiscovery({ ...good, ...patch }, TODAY).errors.join(" ");
    expect(bad({ discoveredAt: "2027-01-01" })).toMatch(/future/);
    expect(bad({ pipeline: "professional_1099" })).toMatch(/pipeline must be/);
    expect(
      bad({
        verification: "verified",
        facts: [{ area: "trigger", statement: "no link" }],
      }),
    ).toMatch(/needs at least one fact with a sourceUrl/);
    expect(bad({ source: "<bad>" })).toMatch(/source must be/);
    expect(bad({ company: { legalName: "" } })).toMatch(/legalName/);
    expect(bad({ facts: [{ area: "made_up", statement: "x" }] })).toMatch(
      /not a known area/,
    );
    expect(
      bad({
        facts: [{ area: "trigger", statement: "x", sourceUrl: "http://insecure" }],
      }),
    ).toMatch(/https/);
    expect(parseDiscoveryJson("{nope", TODAY).rejected[0]!.errors[0]).toMatch(
      /not valid JSON/,
    );
    expect(
      parseDiscoveryJson('{"schema":"other","records":[]}', TODAY).rejected[0]!
        .errors[0],
    ).toMatch(/schema must be/);
    expect(parseDiscoveryCsv("a,b\n1,2\n", TODAY).rejected[0]!.errors[0]).toMatch(
      /Missing required column/,
    );
  });

  it("a partly bad file imports the good records and reports the bad ones", () => {
    const good = (
      JSON.parse(readFileSync(new URL("discovery-sample.json", SAMPLES), "utf8")) as {
        records: Record<string, unknown>[];
      }
    ).records;
    const p = parseDiscoveryJson(JSON.stringify([good[0], { source: "x" }]), TODAY);
    expect(p.records).toHaveLength(1);
    expect(p.rejected).toHaveLength(1);
    expect(p.rejected[0]!.index).toBe(1);
  });
});

describe("H7 recommendations", () => {
  it("recommends from recorded facts, labels inferred vs verified, and never makes a provisional service advertisable", () => {
    const { s, co } = world();
    const company = s.companies.find((c) => c.id === co)!;
    const recs = recommend(s, company);
    const ids = recs.map((r) => r.serviceId);
    expect(ids).toEqual(
      expect.arrayContaining([
        "hscs_assessment",
        "digital_dvir",
        "transportation_consulting",
      ]),
    );
    expect(recs.every((r) => r.confidence === "inferred" && !r.advertisable)).toBe(
      true,
    );
    verifyFact(s, co, 3, "https://example.test/dvir", ctx());
    const dvir = recommend(s, s.companies[0]!).find(
      (r) => r.serviceId === "digital_dvir",
    )!;
    expect(dvir.confidence).toBe("verified");
    expect(dvir.advertisable).toBe(false);
    expect(SERVICES.every((x) => x.status !== "active")).toBe(true);
    expect(allowedServices(s)).toEqual([]);
    s.settings = { outreachServices: ["hscs_assessment"] };
    expect(advertisable(s, "hscs_assessment")).toBe(true);
    expect(advertisable(s, "digital_dvir")).toBe(false);
    expect(advertisable(s, "not_a_service")).toBe(false);
  });

  it("recommends nothing on no evidence, and an AI answer is checked against the facts and the catalog", () => {
    const s = emptyState();
    applyImport(s, [{ legalName: "Empty Co", identifiers: [], facts: [] }], "t", ctx());
    expect(
      recommend(s, s.companies[0]!).filter((r) => r.serviceId !== "website_hosting"),
    ).toEqual([]);
    const { s: w, co } = world();
    const company = w.companies.find((c) => c.id === co)!;
    const out = validateAiRecommendations(w, company, {
      recommendations: [
        { serviceId: "digital_dvir", reason: "paper forms", evidence: [3] },
        { serviceId: "made_up_service", reason: "x", evidence: [0] },
        { serviceId: "fleet_management", reason: "no evidence cited", evidence: [] },
        { serviceId: "route_management", reason: "bad index", evidence: [99] },
        {
          serviceId: "dispatch_management",
          reason: "claims verified",
          evidence: [0],
          confidence: "verified",
        },
      ],
    });
    expect(out.map((x) => x.serviceId)).toEqual([
      "digital_dvir",
      "dispatch_management",
    ]);
    expect(
      out.every(
        (x) => x.confidence === "inferred" && !x.advertisable && x.source === "ai",
      ),
    ).toBe(true);
    expect(() => validateAiRecommendations(w, company, "nonsense")).toThrow(
      /expected shape/,
    );
    expect(extractJson('Sure! ```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });
});

describe("AI usage limits, cost tracking and fallback", () => {
  const req = { purpose: "t", system: "s", prompt: "p" };
  const parse = (t: string) => t.toUpperCase();
  const run = (s: AgencyState, p: AiProvider | undefined) =>
    runAi(s, p, req, parse, () => "FALLBACK", NOW());

  it("is off by default and falls back with the reason, recording no cost", async () => {
    const s = emptyState();
    const calls = { n: 0 };
    expect(await run(s, fakeProvider("x", calls))).toMatchObject({
      by: "fallback",
      value: "FALLBACK",
      reason: "AI is switched off",
    });
    expect(calls.n).toBe(0);
    expect(s.aiUsage![0]).toMatchObject({
      costCents: 0,
      fellBack: "AI is switched off",
    });
    expect(budgetOf(s).enabled).toBe(false);
  });

  it("falls back with no key, or when the price is not set so cost cannot be tracked", async () => {
    const s = emptyState();
    aiOn(s);
    expect((await run(s, undefined)).reason).toMatch(/no AI key/);
    aiOn(s, { inputCentsPerMTok: 0 });
    expect((await run(s, fakeProvider("x"))).reason).toMatch(
      /price per million tokens/,
    );
  });

  it("tracks tokens and cost per call, and stops at the daily call and cost limits", async () => {
    const s = emptyState();
    aiOn(s, { dailyCalls: 2, dailyCostCents: 1000 });
    const calls = { n: 0 };
    const p = fakeProvider("ok", calls);
    expect(await run(s, p)).toMatchObject({ by: "ai", value: "OK" });
    // 1000 in * 100c/M + 500 out * 500c/M = 0.1 + 0.25 cents.
    expect(s.aiUsage![0]!.costCents).toBeCloseTo(0.35);
    await run(s, p);
    expect((await run(s, p)).reason).toMatch(/call limit/);
    expect(calls.n).toBe(2);
    expect(usageToday(s, NOW())).toMatchObject({ calls: 2 });
    const s2 = emptyState();
    aiOn(s2, { dailyCostCents: 0.4 });
    await run(s2, p);
    await run(s2, p);
    expect((await run(s2, p)).reason).toMatch(/cost limit/);
  });

  it("falls back when the provider throws or the answer is rejected, and still records the cost of a rejected answer", async () => {
    const s = emptyState();
    aiOn(s);
    const boom: AiProvider = {
      name: "b",
      complete: () => Promise.reject(new Error("503 overloaded")),
    };
    expect((await run(s, boom)).reason).toMatch(/request failed.*503/);
    const r = await runAi(
      s,
      fakeProvider("junk"),
      req,
      () => {
        throw new Error("not JSON");
      },
      () => "F",
      NOW(),
    );
    expect(r).toMatchObject({ by: "fallback", value: "F" });
    expect(s.aiUsage!.at(-1)).toMatchObject({ provider: "fake" });
    expect(s.aiUsage!.at(-1)!.costCents).toBeGreaterThan(0);
  });

  it("the Anthropic client sends the key only as a header, parses usage, and never puts the key in an error", async () => {
    let seen:
      { url: string; headers: Record<string, string>; body: string } | undefined;
    const f = ((url: string, init: RequestInit) => {
      seen = {
        url,
        headers: init.headers as Record<string, string>,
        body: typeof init.body === "string" ? init.body : "",
      };
      return Promise.resolve(
        new Response(
          JSON.stringify({
            content: [{ type: "text", text: "hello" }],
            usage: { input_tokens: 11, output_tokens: 7 },
          }),
        ),
      );
    }) as unknown as typeof fetch;
    const out = await new AnthropicProvider("sk-SECRET", f).complete(
      { purpose: "p", system: "s", prompt: "hi" },
      { model: "m", maxOutputTokens: 50 },
    );
    expect(out).toEqual({ text: "hello", inputTokens: 11, outputTokens: 7 });
    expect(seen!.url).toBe("https://api.anthropic.com/v1/messages");
    expect(seen!.headers["x-api-key"]).toBe("sk-SECRET");
    expect(seen!.body).not.toContain("sk-SECRET");
    const fail = (() =>
      Promise.resolve(new Response("{}", { status: 401 }))) as unknown as typeof fetch;
    await expect(
      new AnthropicProvider("sk-SECRET", fail).complete(
        { purpose: "p", system: "s", prompt: "hi" },
        { model: "m", maxOutputTokens: 5 },
      ),
    ).rejects.toThrow(/^Anthropic answered 401$/);
  });
});

describe("H9 outreach writing", () => {
  const input = (
    s: AgencyState,
    co: string,
    ct: string,
    kind: Parameters<typeof composeOutreach>[0]["kind"],
  ) => ({
    company: s.companies.find((c) => c.id === co)!,
    contact: s.contacts.find((c) => c.id === ct)!,
    kind,
    senderName: "Keith Herman",
    senderTitle: "founder of HSCS",
    allowed: allowedServices(s),
  });

  it("every kind of message passes the gate, carries the opt-out, and names no service or price while none is cleared", () => {
    const { s, co, ct } = world();
    for (const kind of [
      "initial_intro",
      "consulting",
      "driver_recruitment",
      "software",
      "follow_up",
      "meeting_request",
      "proposal_follow_up",
    ] as const) {
      const d = composeOutreach(input(s, co, ct, kind));
      expect(
        checkDraft(d.subject, d.body, s.companies[0]!, blockedServiceNames(s)),
        kind,
      ).toEqual({ ok: true, problems: [] });
      expect(d.body).not.toMatch(/\$|assessment|recruitment|DVIR/i);
    }
  });

  it("names a service only after a person clears it, and still never shows a price", () => {
    const { s, co, ct } = world();
    s.settings = { outreachServices: ["hscs_assessment"] };
    const d = composeOutreach(input(s, co, ct, "consulting"));
    expect(d.body).toContain("a short, evidence-based assessment");
    expect(
      checkDraft(d.subject, d.body, s.companies[0]!, blockedServiceNames(s)).ok,
    ).toBe(true);
    const priced = checkDraft(
      "Hi",
      `${d.body}\nIt costs $495.`,
      s.companies[0]!,
      blockedServiceNames(s),
    );
    expect(priced.problems.join()).toMatch(/\$4/);
    expect(
      checkDraft(
        "Hi",
        `${d.body}\nWe offer Digital DVIR.`,
        s.companies[0]!,
        blockedServiceNames(s),
      ).problems.join(),
    ).toMatch(/Digital DVIR.*not cleared/);
  });

  it("the AI writer is used when it passes the gate, and the template is used when it does not", async () => {
    const { s, co, ct } = world();
    aiOn(s);
    const ok = JSON.stringify({
      subject: "A note for Test Freight",
      body: "Hello Pat,\n\nI work with operators on how their operations run.\n\nKeith\n{{postal_address}}\n{{unsubscribe_link}}",
    });
    const a = await composeWithAi(
      s,
      fakeProvider(ok),
      input(s, co, ct, "initial_intro"),
      NOW(),
    );
    expect(a).toMatchObject({
      by: "ai",
      value: { writer: "fake", template: "ai-initial_intro" },
    });
    for (const bad of [
      JSON.stringify({
        subject: "x",
        body: "Hi. Our assessment is $495. {{postal_address}} {{unsubscribe_link}}",
      }),
      JSON.stringify({
        subject: "x",
        body: "Hi, we noticed you run 40 trucks. {{postal_address}} {{unsubscribe_link}}",
      }),
      JSON.stringify({
        subject: "x",
        body: "Hi. Try our Digital DVIR. {{postal_address}} {{unsubscribe_link}}",
      }),
      JSON.stringify({ subject: "x", body: "Hi, no opt-out." }),
      "not json at all",
    ]) {
      const r = await composeWithAi(
        s,
        fakeProvider(bad),
        input(s, co, ct, "initial_intro"),
        NOW(),
      );
      expect(r.by).toBe("fallback");
      expect(r.value.writer).toBe("template");
      expect(
        checkDraft(
          r.value.subject,
          r.value.body,
          s.companies[0]!,
          blockedServiceNames(s),
        ).ok,
      ).toBe(true);
    }
  });

  it("the AI prompt carries only verified facts and the one cleared service", async () => {
    const { s, co, ct } = world();
    aiOn(s);
    verifyFact(s, co, 2, "https://example.test/x", ctx());
    let prompt = "";
    const spy: AiProvider = {
      name: "spy",
      complete: (r) => {
        prompt = r.prompt;
        return Promise.resolve({ text: "{}", inputTokens: 1, outputTokens: 1 });
      },
    };
    await composeWithAi(s, spy, input(s, co, ct, "initial_intro"), NOW());
    expect(prompt).toContain("New operations director started");
    expect(prompt).not.toContain("paper inspection");
    expect(prompt).not.toContain("40 power units");
    expect(prompt).toContain('"service":null');
  });
});

describe("H11 follow-ups and sending limits", () => {
  function sent() {
    const { s, co, ct } = world();
    s.settings = { postalAddress: "1 Test Way", legalCleared: EMAIL_OUTREACH_ITEMS };
    claimCompany(s, co, "hscs_consulting", ctx());
    const d = createDraft(s, { companyId: co, contactId: ct }, ctx());
    decideDraft(s, d, true, ctx());
    markSent(s, d, undefined, ctx());
    return { s, co, ct, d };
  }

  it("schedules the cadence 3, 7, 14 days, one step at a time, and stops when they reply", () => {
    const { s, co, ct } = sent();
    expect(s.followUps.map((f) => f.due)).toEqual(["2026-12-20"]);
    const f1 = createDraft(
      s,
      { companyId: co, contactId: ct, kind: "follow_up" },
      ctx(),
    );
    decideDraft(s, f1, true, ctx());
    markSent(s, f1, undefined, ctx());
    expect(s.followUps.map((f) => f.due)).toEqual(["2026-12-20", "2026-12-24"]);
    logReply(s, co, "they answered", ctx());
    expect(s.followUps.every((f) => f.doneAt)).toBe(true);
    expect(() =>
      createDraft(s, { companyId: co, contactId: ct, kind: "follow_up" }, ctx()),
    ).toThrow(/replied/);
    // A meeting request after a reply is fine.
    expect(() =>
      createDraft(s, { companyId: co, contactId: ct, kind: "meeting_request" }, ctx()),
    ).not.toThrow();
  });

  it("refuses a follow-up with nothing sent, after an unsubscribe, and past three follow-ups", () => {
    const { s, co, ct } = world();
    claimCompany(s, co, "hscs_consulting", ctx());
    expect(() =>
      createDraft(s, { companyId: co, contactId: ct, kind: "follow_up" }, ctx()),
    ).toThrow(/Nothing has been sent/);
    const w = sent();
    for (let i = 0; i < 3; i++) {
      const f = createDraft(
        w.s,
        { companyId: w.co, contactId: w.ct, kind: "follow_up" },
        ctx(),
      );
      decideDraft(w.s, f, true, ctx());
      markSent(w.s, f, 1, ctx());
    }
    expect(() =>
      createDraft(w.s, { companyId: w.co, contactId: w.ct, kind: "follow_up" }, ctx()),
    ).toThrow(/3 follow-ups/);
    recordUnsubscribe(w.s, "pat@testfreight.example", "asked", ctx());
    expect(w.s.followUps.every((f) => f.doneAt)).toBe(true);
    expect(() =>
      createDraft(
        w.s,
        { companyId: w.co, contactId: w.ct, kind: "meeting_request" },
        ctx(),
      ),
    ).toThrow(/suppression/);
  });

  it("enforces the daily sending limit", () => {
    const { s, co } = world();
    s.settings = {
      postalAddress: "1 Test Way",
      dailySendLimit: 1,
      legalCleared: EMAIL_OUTREACH_ITEMS,
    };
    for (const [i, email] of ["a@x.example", "b@x.example"].entries()) {
      addContact(s, { companyId: co, email, source: "test" }, ctx());
      void i;
    }
    claimCompany(s, co, "hscs_consulting", ctx());
    const [c1, c2] = [s.contacts[1]!, s.contacts[2]!];
    const d1 = createDraft(s, { companyId: co, contactId: c1.id }, ctx());
    const d2 = createDraft(s, { companyId: co, contactId: c2.id }, ctx());
    decideDraft(s, d1, true, ctx());
    decideDraft(s, d2, true, ctx());
    markSent(s, d1, undefined, ctx());
    expect(() => markSent(s, d2, undefined, ctx())).toThrow(/daily sending limit of 1/);
  });
});

describe("H6 and H8 research evidence and decision-makers", () => {
  it("lists known, inferred and unknown topics and never presents an inference as a fact", () => {
    const { s, co } = world();
    const list = researchChecklist(
      s.companies.find((c) => c.id === co)!,
      s.contacts,
    );
    const by = (t: string) => list.find((x) => x.topic.startsWith(t))!;
    expect(by("Website").state).toBe("inferred");
    expect(by("Fleet size").state).toBe("inferred");
    expect(by("Public customer reviews").state).toBe("unknown");
    expect(by("Possible operational inefficiencies").state).toBe("inferred");
    expect(by("Identifiable decision-makers").state).toBe("inferred");
    verifyFact(s, co, 1, "https://example.test/f", ctx());
    expect(
      researchChecklist(s.companies[0]!, s.contacts).find(
        (x) => x.topic === "Fleet size",
      )!.state,
    ).toBe("verified");
  });

  it("evidence needs a known area and an https source, is stored as inferred, and is not duplicated", () => {
    const { s, co } = world();
    const add = (over: Record<string, unknown> = {}) =>
      addEvidence(
        s,
        {
          companyId: co,
          area: "review",
          statement: "Reviews mention late pickups",
          sourceUrl: "https://reviews.example/x",
          source: "manual",
          ...over,
        },
        ctx(),
      );
    add();
    expect(s.companies[0]!.facts.at(-1)).toMatchObject({
      kind: "inferred",
      area: "review",
      source: "manual",
    });
    expect(() => add()).toThrow(/already recorded/);
    expect(() => add({ area: "bogus", statement: "z" })).toThrow(
      /Unknown evidence area/,
    );
    expect(() => add({ statement: "q", sourceUrl: "http://x" })).toThrow(/https/);
  });

  it("the website collector records what a page says as inferred, with its link, and reports an unreachable site without blaming the business", async () => {
    const { s, co } = world();
    const page = (status: number, body: string) => ({
      fetchPage: () =>
        Promise.resolve({ status, finalUrl: "https://testfreight.example/", body }),
    });
    const n = await runResearch(
      s,
      co,
      page(
        200,
        "<h1>Now hiring drivers</h1> We run 3 terminals. Powered by Samsara and McLeod TMS.",
      ),
      ctx(),
    );
    expect(n).toBe(4);
    const co1 = s.companies[0]!;
    expect(
      co1.facts
        .filter((f) => f.source === "website_scan")
        .every(
          (f) =>
            f.kind === "inferred" && f.sourceUrl === "https://testfreight.example/",
        ),
    ).toBe(true);
    expect(co1.facts.find((f) => f.area === "technology")!.statement).toMatch(
      /samsara, mcleod/,
    );
    expect(
      await runResearch(
        s,
        co,
        page(
          200,
          "<h1>Now hiring drivers</h1> We run 3 terminals. Powered by Samsara and McLeod TMS.",
        ),
        ctx(),
      ),
    ).toBe(0);
    const bad = await collectWebsite(
      co1,
      { fetchPage: () => Promise.reject(new Error("ENOTFOUND")) },
      TODAY,
    );
    expect(bad[0]!.statement).toMatch(/says nothing about the business/);
    expect((await collectWebsite(co1, page(404, ""), TODAY))[0]!.statement).toMatch(
      /status 404/,
    );
    expect(
      await collectWebsite(
        { ...co1, website: undefined as unknown as string },
        page(200, ""),
        TODAY,
      ),
    ).toEqual([]);
  });

  it("ranks economic buyers first, treats a filing name as unconfirmed, and requires a source to add or confirm a contact", () => {
    const { s, co } = world();
    const filing = addContact(
      s,
      {
        companyId: co,
        fullName: "J Filer",
        roleTitle: "Company officer (FMCSA filing)",
        source: "FMCSA census filing",
      },
      ctx(),
    );
    const ops = addContact(
      s,
      {
        companyId: co,
        fullName: "Olivia Ops",
        roleTitle: "Director of Operations",
        email: "olivia@testfreight.example",
        source: "company website",
        sourceUrl: "https://testfreight.example/team",
      },
      ctx(),
    );
    const ranked = rankContacts(s.contacts);
    expect(ranked.map((r) => r.roleClass)).toEqual([
      "economic",
      "operational",
      "filing",
    ]);
    expect(ranked[2]!.note).toMatch(/unconfirmed/);
    expect(() =>
      addContact(s, { companyId: co, fullName: "X", source: " " }, ctx()),
    ).toThrow(/where this contact came from/);
    expect(() =>
      addContact(
        s,
        { companyId: co, email: "olivia@testfreight.example", source: "x" },
        ctx(),
      ),
    ).toThrow(/already on file/);
    expect(() =>
      addContact(s, { companyId: co, email: "bad", source: "x" }, ctx()),
    ).toThrow(/valid email/);
    recordUnsubscribe(s, "stop@testfreight.example", "asked", ctx());
    expect(() =>
      addContact(
        s,
        { companyId: co, email: "stop@testfreight.example", source: "x" },
        ctx(),
      ),
    ).toThrow(/do-not-contact/);
    expect(ranked.find((r) => r.contact.id === ops)!.note).toMatch(/not yet confirmed/);
    void filing;
  });
});

describe("H12 proposals", () => {
  function deal() {
    const { s, co } = world();
    const opp = createOpportunity(
      s,
      { companyId: co, pipeline: "hscs_consulting", service: "hscs_assessment" },
      ctx(),
    );
    const lines = [
      {
        serviceId: "hscs_assessment",
        description: "Operations assessment",
        amountCents: 49_500,
        billing: "one_time" as const,
      },
      {
        serviceId: "transportation_consulting",
        description: "Monthly advisory",
        amountCents: 200_000,
        billing: "retainer" as const,
      },
    ];
    return { s, co, opp, lines };
  }

  it("a proposal that prices an uncleared service is marked provisional and cannot be approved", () => {
    const { s, opp, lines } = deal();
    const id = buildProposal(
      s,
      { opportunityId: opp, title: "HSCS proposal", lines, preparedBy: "Keith Herman" },
      ctx(),
    );
    expect(s.proposals![0]).toMatchObject({
      provisionalPricing: true,
      status: "draft",
      totalCents: 249_500,
    });
    expect(s.proposals![0]!.body).toContain(
      "DRAFT. Contains pricing that has not been approved",
    );
    expect(() => approveProposal(s, id, ctx())).toThrow(/not been approved for use/);
    s.settings = { outreachServices: ["hscs_assessment", "transportation_consulting"] };
    const id2 = buildProposal(
      s,
      { opportunityId: opp, title: "HSCS proposal", lines, preparedBy: "Keith Herman" },
      ctx(),
    );
    expect(() => approveProposal(s, id2, ctx("system"))).toThrow(/named person/);
    approveProposal(s, id2, ctx());
    expect(s.proposals!.find((p) => p.id === id2)).toMatchObject({
      status: "approved",
      approvedBy: "keith",
      provisionalPricing: false,
    });
  });

  it("sent moves the deal to proposal submitted; accepted records contracted revenue once and closes it won", () => {
    const { s, co, opp, lines } = deal();
    s.settings = { outreachServices: ["hscs_assessment", "transportation_consulting"] };
    scoreAll(s, NOW());
    s.scores[0]!.override = {
      priority: "medium",
      reason: "test",
      by: "keith",
      at: "x",
    };
    const id = buildProposal(
      s,
      { opportunityId: opp, title: "P", lines, preparedBy: "K" },
      ctx(),
    );
    expect(() => markProposalSent(s, id, ctx())).toThrow(/approved/);
    approveProposal(s, id, ctx());
    markProposalSent(s, id, ctx());
    expect(s.opportunities![0]!.stage).toBe("proposal_submitted");
    acceptProposal(s, id, "agency_os", ctx());
    expect(s.opportunities![0]!.stage).toBe("closed_won");
    expect(s.revenue!.map((r) => [r.kind, r.billing, r.amountCents, r.ref])).toEqual([
      ["contracted", "one_time", 49_500, `proposal:${id}:1`],
      ["contracted", "retainer", 200_000, `proposal:${id}:2`],
    ]);
    expect(forecast(s)).toMatchObject({ contractedCents: 249_500, mrrCents: 200_000 });
    expect(() => acceptProposal(s, id, "agency_os", ctx())).toThrow(
      /Only a sent proposal/,
    );
    void co;
  });

  it("refuses bad lines", () => {
    const { s, opp } = deal();
    const bad = (l: object) => () =>
      buildProposal(
        s,
        {
          opportunityId: opp,
          title: "P",
          lines: [
            {
              serviceId: "hscs_assessment",
              description: "d",
              amountCents: 100,
              billing: "one_time",
              ...l,
            },
          ],
          preparedBy: "K",
        },
        ctx(),
      );
    expect(bad({ amountCents: 0 })).toThrow(/price/);
    expect(bad({ serviceId: "nope" })).toThrow(/Unknown service/);
    expect(bad({ description: " " })).toThrow(/description/);
  });
});

describe("H10 Gmail adapter (draft and read only)", () => {
  it("builds a safe RFC 822 message and refuses header injection", () => {
    const raw = toRfc822({
      to: "a@b.example",
      from: "k@h.example",
      subject: "Hi\r\nBcc: x@y.example",
      body: "line1\nline2",
    });
    expect(raw).not.toMatch(/\r\nBcc:/);
    expect(raw).toContain("line1\r\nline2");
    expect(() =>
      toRfc822({
        to: "a@b.example, c@d.example",
        from: "k@h.example",
        subject: "s",
        body: "b",
      }),
    ).toThrow(/Invalid email/);
    expect(() =>
      toRfc822({ to: "bad", from: "k@h.example", subject: "s", body: "b" }),
    ).toThrow(/Invalid email/);
  });

  it("creates a draft and lists replies, using only drafts and thread reads; it has no send method", async () => {
    const calls: { url: string; method: string }[] = [];
    const f = ((url: string, init?: RequestInit) => {
      calls.push({ url, method: init?.method ?? "GET" });
      if (url.endsWith("/drafts"))
        return Promise.resolve(
          new Response(JSON.stringify({ id: "d1", message: { threadId: "t1" } })),
        );
      return Promise.resolve(
        new Response(
          JSON.stringify({
            messages: [
              {
                id: "m1",
                internalDate: "1765000000000",
                payload: {
                  headers: [
                    { name: "From", value: "Keith <k@h.example>" },
                    { name: "Subject", value: "Hi" },
                  ],
                },
              },
              {
                id: "m2",
                internalDate: "1765100000000",
                payload: {
                  headers: [
                    { name: "From", value: "Pat <pat@testfreight.example>" },
                    { name: "Subject", value: "Re: Hi" },
                  ],
                },
              },
            ],
          }),
        ),
      );
    }) as unknown as typeof fetch;
    const g = new GmailRestGateway("tok", f);
    expect(
      await g.createDraft({
        to: "pat@testfreight.example",
        from: "k@h.example",
        subject: "Hi",
        body: "b",
      }),
    ).toEqual({ draftId: "d1", threadId: "t1" });
    const replies = await g.findReplies(["t1"], "k@h.example");
    expect(replies).toHaveLength(1);
    expect(replies[0]).toMatchObject({
      messageId: "m2",
      from: expect.stringContaining("pat@"),
    });
    expect(
      calls
        .map((c) => c.url)
        .every((u) => /\/(drafts|threads\/)/.test(u) && !/send/i.test(u)),
    ).toBe(true);
    expect("send" in g).toBe(false);
    await expect(new NoMailbox().createDraft()).rejects.toThrow(/not been granted/);
  });
});
