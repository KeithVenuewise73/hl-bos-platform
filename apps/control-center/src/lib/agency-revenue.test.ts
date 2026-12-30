import { readFileSync } from "node:fs";

import {
  MemoryRepository,
  applyImport,
  createOpportunity,
  emptyState,
  type AiProvider,
} from "@hl-bos/agency-os";
import { describe, expect, it } from "vitest";

import {
  assistCompany,
  importDiscovery,
  importManual,
  ingestApi,
  recommendServices,
  revenue,
  writeMessage,
} from "./agency-revenue.ts";

const SAMPLE = readFileSync(
  new URL("../../../../docs/agency-os/samples/discovery-sample.json", import.meta.url),
  "utf8",
);
const TOKEN = "t".repeat(32);
const provider = (text: string): AiProvider => ({
  name: "fake",
  complete: () => Promise.resolve({ text, inputTokens: 1000, outputTokens: 400 }),
});

async function withAi(repo: MemoryRepository) {
  const s = await repo.load();
  s.settings = {
    ai: { enabled: true, inputCentsPerMTok: 100, outputCentsPerMTok: 500 },
    postalAddress: "1 Test Way",
  };
  await repo.save(s);
}

describe("H14 ingestion through the console", () => {
  it("a check imports nothing; a real import opens one opportunity per record", async () => {
    const repo = new MemoryRepository();
    expect((await importDiscovery(repo, SAMPLE, "json", true)).message).toMatch(
      /Check only, nothing saved. 2 new companies, 0 already on file, 2 opportunities/,
    );
    expect((await repo.load()).companies).toHaveLength(0);
    expect((await importDiscovery(repo, SAMPLE, "json", false)).ok).toBe(true);
    const s = await repo.load();
    expect(s.companies).toHaveLength(2);
    expect(s.opportunities).toHaveLength(2);
    expect(s.scores).toHaveLength(2);
    const bad = await importDiscovery(repo, "[{}]", "json", false);
    expect(bad.ok).toBe(false);
    expect(bad.message).toMatch(/source must be/);
  });

  it("the API refuses with no token configured, a missing or wrong token, and accepts only the right one", async () => {
    const repo = new MemoryRepository();
    expect((await ingestApi(repo, `Bearer ${TOKEN}`, undefined, SAMPLE)).status).toBe(
      503,
    );
    expect((await ingestApi(repo, `Bearer ${TOKEN}`, "short", SAMPLE)).status).toBe(
      503,
    );
    expect((await ingestApi(repo, null, TOKEN, SAMPLE)).status).toBe(401);
    expect(
      (await ingestApi(repo, `Bearer ${"x".repeat(32)}`, TOKEN, SAMPLE)).status,
    ).toBe(401);
    expect(
      (await ingestApi(repo, `Bearer ${TOKEN.slice(1)}`, TOKEN, SAMPLE)).status,
    ).toBe(401);
    expect((await repo.load()).companies).toHaveLength(0);
    const ok = await ingestApi(repo, `Bearer ${TOKEN}`, TOKEN, SAMPLE);
    expect(ok.status).toBe(200);
    expect((await repo.load()).companies).toHaveLength(2);
    expect((await ingestApi(repo, `Bearer ${TOKEN}`, TOKEN, "not json")).status).toBe(
      422,
    );
    expect(
      (await ingestApi(repo, `Bearer ${TOKEN}`, TOKEN, "x".repeat(5_000_001))).status,
    ).toBe(413);
  });
});

describe("H7 and H9 through the console", () => {
  async function seeded() {
    const repo = new MemoryRepository();
    await importDiscovery(repo, SAMPLE, "json", false);
    const s = await repo.load();
    const co = s.companies.find((c) => c.legalName.startsWith("Sample Freight"))!;
    return { repo, co: co.id, ct: s.contacts.find((c) => c.companyId === co.id)!.id };
  }

  it("recommendations come from the rules when AI is off, and say so", async () => {
    const { repo, co } = await seeded();
    const r = await recommendServices(repo, co, undefined);
    expect(r.message).toMatch(/from the rules \(AI is switched off\)/);
    expect(
      (await repo.load()).companies
        .find((c) => c.id === co)!
        .recommendations!.every((x) => !x.advertisable),
    ).toBe(true);
  });

  it("an AI recommendation is used only when it cites recorded facts and names real services", async () => {
    const { repo, co } = await seeded();
    await withAi(repo);
    const good = JSON.stringify({
      recommendations: [
        {
          serviceId: "transportation_consulting",
          reason: "new operations director",
          evidence: [0],
        },
      ],
    });
    expect((await recommendServices(repo, co, provider(good))).message).toMatch(
      /from the AI, checked against the recorded facts/,
    );
    const fake = JSON.stringify({
      recommendations: [{ serviceId: "made_up", reason: "x", evidence: [0] }],
    });
    const r = await recommendServices(repo, co, provider(fake));
    expect(r.message).toMatch(/from the rules \(the AI answer was rejected/);
    const s = await repo.load();
    expect(s.aiUsage).toHaveLength(2);
    expect(s.aiUsage![0]!.fellBack).toBeUndefined();
    expect(s.aiUsage![1]!.fellBack).toMatch(/rejected/);
    expect(s.aiUsage![0]!.costCents).toBeGreaterThan(0);
  });

  it("writes a draft with the AI writer when its text passes the gate, otherwise with the template, and never sends", async () => {
    const { repo, co, ct } = await seeded();
    await withAi(repo);
    const ok = JSON.stringify({
      subject: "A note",
      body: "Hello Pat,\n\nI work with operators on how their operations run.\n\nKeith\n{{postal_address}}\n{{unsubscribe_link}}",
    });
    expect(
      (await writeMessage(repo, co, ct, "initial_intro", provider(ok))).message,
    ).toMatch(/written by the AI/);
    let s = await repo.load();
    expect(s.drafts[0]).toMatchObject({
      status: "draft",
      writer: "fake",
      kind: "initial_intro",
    });
    const priced = JSON.stringify({
      subject: "A note",
      body: "Hi. Only $99. {{postal_address}} {{unsubscribe_link}}",
    });
    s.drafts[0]!.status = "rejected";
    await repo.save(s);
    const r = await writeMessage(repo, co, ct, "initial_intro", provider(priced));
    expect(r.message).toMatch(/written by the template \(the AI answer was rejected/);
    s = await repo.load();
    expect(s.drafts.at(-1)).toMatchObject({ writer: "template", status: "draft" });
    expect((await writeMessage(repo, co, ct, "bogus", undefined)).message).toMatch(
      /Unknown message type/,
    );
  });
});

describe("settings", () => {
  it("saves weights, thresholds, AI limits and cleared services without code changes, and re-scores", async () => {
    const repo = new MemoryRepository();
    await importDiscovery(repo, SAMPLE, "json", false);
    const r = await revenue.settings(repo, {
      w_need: "10",
      w_pain: "10",
      w_alignment: "10",
      w_profile: "10",
      w_revenue: "10",
      w_access: "10",
      w_geo: "50",
      highPriority: "80",
      mediumPriority: "40",
      minCompleteness: "50",
      targetStates: "NY, PA",
      aiEnabled: "on",
      aiCalls: "5",
      aiDollars: "1.5",
      aiIn: "1",
      aiOut: "5",
      aiModel: "m",
      dailySendLimit: "3",
      clear_hscs_assessment: "on",
    });
    expect(r.ok).toBe(true);
    const s = await repo.load();
    expect(s.settings!.scoring!.weights!.geo).toBeCloseTo(45.4545, 3);
    expect(s.settings).toMatchObject({
      dailySendLimit: 3,
      outreachServices: ["hscs_assessment"],
      ai: {
        enabled: true,
        dailyCalls: 5,
        dailyCostCents: 150,
        inputCentsPerMTok: 100,
        outputCentsPerMTok: 500,
      },
    });
    expect((await revenue.settings(repo, { w_need: "-5" })).ok).toBe(false);
  });
});

describe("opportunity estimate lines in the console", () => {
  it("adds lines, keeps blanks unknown, rejects bad input with a plain message, and clears", async () => {
    const repo = new MemoryRepository();
    await importDiscovery(repo, SAMPLE, "json", false);
    const s0 = await repo.load();
    const opp = s0.opportunities![0]!.id;
    const unknown = await revenue.addLine(repo, {
      opp,
      service: "transportation_consulting",
      quantity: "1",
      assumptions: "Owner guess",
    });
    expect(unknown.message).toMatch(/value is unknown/);
    expect((await repo.load()).opportunities![0]!.valueCents).toBeUndefined();
    const ok = await revenue.addLine(repo, {
      opp,
      service: "transportation_consulting",
      quantity: "2",
      oneTime: "1000",
      monthly: "100",
      assumptions: "Two sites",
      probability: "40",
    });
    expect(ok.message).toMatch(/Estimate is now \$4,400/);
    const bad = await revenue.addLine(repo, {
      opp,
      service: "transportation_consulting",
      quantity: "1",
      placement: "10",
      commission: "10",
      assumptions: "x",
    });
    expect(bad.ok).toBe(false);
    expect((await repo.load()).opportunities![0]!.lines).toHaveLength(2);
    expect((await revenue.value(repo, opp, "5", "")).ok).toBe(false);
    expect((await revenue.clearLines(repo, opp)).ok).toBe(true);
    expect((await repo.load()).opportunities![0]!.valueCents).toBeUndefined();
  });
});

describe("catalog review in the console", () => {
  it("edits, approves and withdraws an offer, and refuses approval without terms", async () => {
    const repo = new MemoryRepository();
    expect((await revenue.offerApprove(repo, "website_standard")).ok).toBe(false);
    const saved = await revenue.offerSave(repo, "website_standard", {
      price_setup: "995",
      price_hosting: "49",
      terms: "Half to start, half at launch",
    });
    expect(saved.ok).toBe(true);
    expect((await revenue.offerApprove(repo, "website_standard")).message).toMatch(
      /activates nothing|Nothing is activated/,
    );
    expect((await repo.load()).catalog!["website_standard"]!.status).toBe("approved");
    await revenue.offerSave(repo, "website_standard", {
      price_setup: "1200",
      terms: "x",
    });
    expect((await repo.load()).catalog!["website_standard"]!.status).toBe(
      "provisional",
    );
    expect(
      (
        await revenue.offerSave(repo, "website_standard", {
          price_setup: "-3",
          terms: "x",
        })
      ).ok,
    ).toBe(false);
  });
});

describe("manual entry and research notes", () => {
  const manual = {
    source: "Operations brief",
    discoveredAt: "2026-12-10",
    company: "Manual Freight Example",
    pipeline: "hscs_consulting",
    verification: "inferred",
    state: "NY",
    need: "Paper dispatch",
    evidence: "Mentions dispatch sheets",
    evidenceUrl: "https://manual.example/a",
    area: "inefficiency",
    contactEmail: "a@manual.example",
  };

  it("goes through the same checks as a file, including check-only and duplicates", async () => {
    const repo = new MemoryRepository();
    expect((await importManual(repo, manual, true)).message).toMatch(
      /Check only, nothing saved. 1 new compan/,
    );
    expect((await repo.load()).companies).toHaveLength(0);
    expect((await importManual(repo, manual, false)).ok).toBe(true);
    expect((await importManual(repo, manual, false)).message).toMatch(
      /0 new companies, 1 already on file/,
    );
    expect((await importManual(repo, { ...manual, source: "" }, false)).ok).toBe(false);
    expect(
      (await importManual(repo, { ...manual, pipeline: "professional_revenue" }, false))
        .ok,
    ).toBe(false);
    expect((await repo.load()).companies).toHaveLength(1);
  });

  it("prepares advisory notes from the template when no AI is configured", async () => {
    const repo = new MemoryRepository();
    await importManual(repo, manual, false);
    const id = (await repo.load()).companies[0]!.id;
    const r = await assistCompany(repo, id, "meeting_brief", undefined);
    expect(r.message).toMatch(/from the template \(AI is switched off\)/);
    expect((await repo.load()).companies[0]!.briefs!["meeting_brief"]!.text).toMatch(
      /Meeting brief/,
    );
    expect((await assistCompany(repo, id, "bogus", undefined)).ok).toBe(false);
  });
});

describe("recruitment legal hold", () => {
  it("records no recruitment money, by pipeline or by platform", async () => {
    const s = emptyState();
    let n = 0;
    const c = { now: () => new Date("2026-12-30"), newId: () => `h${++n}`, actor: "t" };
    applyImport(
      s,
      [{ legalName: "Sample Freight", identifiers: [], facts: [] }],
      "x",
      c,
    );
    const companyId = s.companies[0]!.id;
    const recruit = createOpportunity(
      s,
      { companyId, pipeline: "hscs_driver_recruitment" },
      c,
    );
    const consult = createOpportunity(s, { companyId, pipeline: "hscs_consulting" }, c);
    const repo = new MemoryRepository(s);
    for (const [opportunityId, platform] of [
      [recruit, "agency_os"],
      [consult, "driver_recruitment"],
    ] as const) {
      const r = await revenue.money(repo, {
        opportunityId,
        kind: "invoiced",
        billing: "placement_fee",
        dollars: "500",
        platform,
        ref: "INV-1",
      });
      expect(r.message).toMatch(/legal hold/);
    }
    expect((await repo.load()).revenue ?? []).toHaveLength(0);
  });
});
