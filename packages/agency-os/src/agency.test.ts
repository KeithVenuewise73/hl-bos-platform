import { describe, expect, it } from "vitest";

import {
  applyImport,
  overridePriority,
  priorityOf,
  resolveConfig,
  checkDraft,
  claimCompany,
  completeFollowUp,
  composeOutreach,
  createDraft,
  dailyActions,
  decideDraft,
  disqualify,
  emptyState,
  explainScore,
  fmcsaUrl,
  funnel,
  loadFmcsa,
  logReply,
  mapFmcsa,
  EMAIL_OUTREACH_ITEMS,
  markSent,
  parseCsv,
  parseProspectCsv,
  prepareForSending,
  recordUnsubscribe,
  scoreAll,
  scoreCompany,
  verifyFact,
  type AgencyState,
  type Ctx,
} from "./index.ts";

let n = 0;
const clock = { t: Date.parse("2026-12-17T12:00:00Z") };
const ctx = (actor = "keith"): Ctx => ({
  now: () => new Date(clock.t),
  newId: () => `id${++n}`,
  actor,
});
const DAY = 86_400_000;

const CSV = `Company,Website,City,State,Email,Contact,Title,DOT,Industry,Trucks,Notes,Extra
Acme Freight LLC,https://www.acmefreight.example/about,Buffalo,ny,pat@acmefreight.example,Pat Owner,Owner,1234567,Trucking,35,New COO started this year,x
ACME FREIGHT,,,,,,,1234567,,,,
Blue Salon,bluesalon.example,Albany,NY,hello@bluesalon.example,,,,Salon,,,
,nameless.example,,,,,,,,,,
Bad Email Co,,,,not-an-email,,,,,,,
`;

function loaded(): { s: AgencyState; ids: Record<string, string> } {
  const s = emptyState();
  const p = parseProspectCsv(CSV, "chatgpt_discovery", "2026-12-17");
  applyImport(s, p.rows, "chatgpt_discovery", ctx());
  const id = (name: string) => s.companies.find((c) => c.legalName === name)!.id;
  return { s, ids: { acme: id("Acme Freight LLC"), salon: id("Blue Salon") } };
}

describe("H1 import", () => {
  it("parses quoted CSV", () => {
    expect(parseCsv('a,b\n"x, y","he said ""hi"""\n')).toEqual([
      ["a", "b"],
      ["x, y", 'he said "hi"'],
    ]);
  });

  it("reads a messy export, reports what it skipped and what it ignored", () => {
    const p = parseProspectCsv(CSV, "chatgpt_discovery", "2026-12-17");
    expect(p.rows.map((r) => r.legalName)).toEqual([
      "Acme Freight LLC",
      "ACME FREIGHT",
      "Blue Salon",
    ]);
    expect(p.skipped.map((x) => x.reason)).toEqual([
      "No company name.",
      "Email is not a valid address.",
    ]);
    expect(p.ignoredColumns).toEqual(["Extra"]);
    expect(p.rows[0]!.identifiers).toEqual([
      { kind: "domain", value: "acmefreight.example" },
      { kind: "dot_number", value: "1234567" },
    ]);
    expect(p.rows[0]!.region).toBe("NY");
  });

  it("refuses a file with no name column", () => {
    const p = parseProspectCsv("foo,bar\n1,2\n", "x", "2026-12-17");
    expect(p.rows).toHaveLength(0);
    expect(p.skipped[0]!.reason).toMatch(/No name column/);
  });

  it("keeps one company per business and imports facts as inferred only", () => {
    const { s } = loaded();
    expect(s.companies).toHaveLength(2);
    expect(
      s.companies.flatMap((c) => c.facts).every((f) => f.kind === "inferred"),
    ).toBe(true);
    const again = applyImport(
      s,
      parseProspectCsv(CSV, "again", "2026-12-18").rows,
      "again",
      ctx(),
    );
    expect(again.created).toBe(0);
    expect(s.companies).toHaveLength(2);
    expect(s.contacts).toHaveLength(2);
  });

  it("skips a suppressed contact on import", () => {
    const s = emptyState();
    recordUnsubscribe(s, "Pat@AcmeFreight.example", "asked", ctx());
    const r = applyImport(s, parseProspectCsv(CSV, "x", "2026-12-17").rows, "x", ctx());
    expect(r.contactsSuppressed).toBe(1);
    expect(s.contacts.some((c) => c.email === "pat@acmefreight.example")).toBe(false);
  });

  it("limits a batch to 1000 and verifying a fact needs a source link", () => {
    expect(() => applyImport(emptyState(), [], "x", ctx())).toThrow(/1 to 1000/);
    const { s, ids } = loaded();
    expect(() => verifyFact(s, ids["acme"]!, 0, "no link", ctx())).toThrow(
      /source link/,
    );
    verifyFact(s, ids["acme"]!, 0, "https://example.test/proof", ctx());
    expect(s.companies.find((c) => c.id === ids["acme"])!.facts[0]!.kind).toBe(
      "verified",
    );
  });
});

describe("H2 FMCSA", () => {
  const rec = {
    dot_number: "5920",
    legal_name: "ROYAL FREIGHT INC",
    phy_city: "YONKERS",
    phy_state: "NY",
    power_units: "310",
    email_address: "Ops@Royal.example",
    company_officer_1: "JANE Q PUBLIC",
    classdef: "AUTHORIZED FOR HIRE",
  };

  it("builds a bounded query for active freight carriers and rejects bad input", () => {
    const u = decodeURIComponent(
      fmcsaUrl({
        state: "NY",
        minPowerUnits: 20,
        maxPowerUnits: 500,
        limit: 5000,
      }).replaceAll("+", " "),
    );
    expect(u).toContain("phy_state='NY'");
    expect(u).toContain("status_code='A'");
    expect(u).toContain("crgo_passengers IS NULL");
    expect(u).toContain("$limit=1000");
    expect(() =>
      fmcsaUrl({
        state: "NY' OR 1=1 --",
        minPowerUnits: 1,
        maxPowerUnits: 2,
        limit: 1,
      }),
    ).toThrow();
    expect(() =>
      fmcsaUrl({ state: "NY", minPowerUnits: 1.5, maxPowerUnits: 2, limit: 1 }),
    ).toThrow();
  });

  it("maps a census record to an inferred, sourced prospect", () => {
    const r = mapFmcsa(rec, "2026-12-17")!;
    expect(r.identifiers).toEqual([{ kind: "dot_number", value: "5920" }]);
    expect(r.city).toBe("Yonkers");
    expect(r.contact).toMatchObject({
      email: "ops@royal.example",
      fullName: "Jane Q Public",
      source: "FMCSA census filing",
    });
    expect(
      r.facts.every(
        (f) => f.kind === "inferred" && f.sourceUrl?.includes("dot_number=5920"),
      ),
    ).toBe(true);
    expect(mapFmcsa({ legal_name: "No DOT" }, "2026-12-17")).toBeNull();
  });

  it("pages, backs off on rate limits and reports a clear failure", async () => {
    const calls: string[] = [];
    const seq = [429, 200];
    const f = ((url: string) => {
      calls.push(url);
      const code = seq.shift() ?? 200;
      return Promise.resolve(
        new Response(JSON.stringify(code === 200 ? [rec] : []), { status: code }),
      );
    }) as unknown as typeof fetch;
    const waits: number[] = [];
    const out = await loadFmcsa(
      { state: "NY", minPowerUnits: 20, maxPowerUnits: 500 },
      {
        fetchFn: f,
        maxRows: 1000,
        sleep: (ms) => Promise.resolve(void waits.push(ms)),
      },
      "2026-12-17",
    );
    expect(out.rows).toHaveLength(1);
    expect(waits).toEqual([2000]);
    const bad = (() =>
      Promise.resolve(new Response("", { status: 429 }))) as unknown as typeof fetch;
    await expect(
      loadFmcsa(
        { state: "NY", minPowerUnits: 20, maxPowerUnits: 500 },
        { fetchFn: bad, maxRows: 10, sleep: () => Promise.resolve() },
        "x",
      ),
    ).rejects.toThrow(/rate limiting/);
  });
});

describe("H3 score (qualification model 0.2)", () => {
  const T = new Date(clock.t);
  it("scores the seven weighted components, separates fit, intent and evidence, and gates on a verified signal", () => {
    const { s, ids } = loaded();
    const acme = s.companies.find((c) => c.id === ids["acme"])!;
    const sc = scoreCompany(acme, s.contacts, T);
    expect(sc.parts.map((p) => [p.points, p.max])).toEqual([
      [5, 20],
      [15, 15],
      [15, 15],
      [10, 10],
      [5, 5],
    ]);
    expect(sc).toMatchObject({
      value: 77,
      fit: 100,
      intent: 25,
      completeness: 65,
      priority: "needs_research",
      eligibility: { status: "eligible" },
    });
    expect(sc.confidence).toBeLessThanOrEqual(100);
    expect(sc.unknown).toEqual([
      "Operational pain and business needs (inferred pain is a hypothesis, not a finding)",
      "Revenue potential: estimated first-year value of this company's best open opportunity",
    ]);
    expect(explainScore(sc)).toMatch(
      /Needs research before outreach.*Not yet researched/,
    );
    // One verified buying signal makes it eligible for high priority.
    verifyFact(s, ids["acme"]!, 2, "https://example.test/new-coo", ctx());
    const after = scoreCompany(
      s.companies.find((c) => c.id === ids["acme"])!,
      s.contacts,
      T,
    );
    expect(after).toMatchObject({ value: 85, priority: "high" });
  });

  it("never scores unknown as zero, and a thin record can never be high", () => {
    const s = emptyState();
    applyImport(
      s,
      [{ legalName: "Mystery Co", identifiers: [], facts: [] }],
      "x",
      ctx(),
    );
    const sc = scoreCompany(s.companies[0]!, s.contacts, T);
    expect(sc).toMatchObject({
      value: null,
      completeness: 0,
      priority: "needs_research",
    });
    expect(sc.unknown).toHaveLength(7);
    expect(sc.eligibility?.status).toBe("unknown");
    expect(sc.confidence).toBeNull();
    const fm = mapFmcsa(
      {
        dot_number: "7",
        legal_name: "FLEET CO",
        phy_state: "NY",
        power_units: "50",
        email_address: "a@fleet.example",
        classdef: "AUTHORIZED FOR HIRE",
        company_officer_1: "A B",
      },
      "2026-12-17",
    )!;
    applyImport(s, [fm], "fmcsa", ctx());
    const f = scoreCompany(s.companies[1]!, s.contacts, T);
    // Census data alone scores well on fit but is only 45% evidenced, so it stays "needs research".
    expect(f).toMatchObject({ completeness: 45, fit: 100, priority: "needs_research" });
  });

  it("scores a passenger carrier and an out-of-state firm low, and excludes a disqualified one", () => {
    const s = emptyState();
    const r = mapFmcsa(
      {
        dot_number: "9",
        legal_name: "KIDS BUS CO",
        phy_state: "TX",
        power_units: "30",
        email_address: "a@b.example",
        classdef: "PRIVATE PASSENGER, BUSINESS",
      },
      "2026-12-17",
    )!;
    applyImport(s, [r], "fmcsa", ctx());
    const sc = scoreCompany(s.companies[0]!, s.contacts, T);
    expect(sc.parts.find((p) => p.rule === "Geographic alignment")!.points).toBe(0);
    expect(sc.parts.find((p) => p.rule.startsWith("Service alignment"))!.points).toBe(
      0,
    );
    disqualify(s, s.companies[0]!.id, "Passenger carrier", ctx());
    expect(scoreCompany(s.companies[0]!, s.contacts, T)).toMatchObject({
      value: null,
      priority: "excluded",
    });
  });

  it("weights are configurable without code changes, are normalised, and are validated", () => {
    const { s, ids } = loaded();
    const acme = s.companies.find((c) => c.id === ids["acme"])!;
    const geoHeavy = scoreCompany(acme, s.contacts, T, {
      weights: {
        need: 0,
        pain: 0,
        alignment: 0,
        profile: 0,
        revenue: 0,
        access: 0,
        geo: 1,
      },
    });
    expect(geoHeavy.value).toBe(100);
    expect(() =>
      resolveConfig({
        weights: {
          need: -1,
          pain: 0,
          alignment: 0,
          profile: 0,
          revenue: 0,
          access: 0,
          geo: 0,
        },
      }),
    ).toThrow(/zero or more/);
    expect(() =>
      resolveConfig({
        weights: {
          need: 0,
          pain: 0,
          alignment: 0,
          profile: 0,
          revenue: 0,
          access: 0,
          geo: 0,
        },
      }),
    ).toThrow(/above zero/);
    expect(() => resolveConfig({ highPriority: 40, mediumPriority: 60 })).toThrow(
      /medium threshold/,
    );
    expect(
      Object.values(
        resolveConfig({
          weights: {
            need: 60,
            pain: 50,
            alignment: 30,
            profile: 30,
            revenue: 30,
            access: 20,
            geo: 10,
          },
        }).weights,
      ).reduce((a, b) => a + b, 0),
    ).toBeCloseTo(100);
    s.settings = { scoring: { targetStates: ["TX"] } };
    scoreAll(s, T);
    expect(
      s.scores
        .find((x) => x.companyId === ids["acme"])!
        .parts.find((p) => p.rule === "Geographic alignment")!.points,
    ).toBe(0);
  });

  it("a manual override needs a reason, is recorded, and survives a re-score", () => {
    const { s, ids } = loaded();
    scoreAll(s, T);
    expect(() => overridePriority(s, ids["acme"]!, "high", " ", "keith", T)).toThrow(
      /why/,
    );
    overridePriority(
      s,
      ids["acme"]!,
      "high",
      "Met the owner at a trade show",
      "keith",
      T,
    );
    scoreAll(s, T);
    const sc = s.scores.find((x) => x.companyId === ids["acme"])!;
    expect(priorityOf(sc)).toBe("high");
    expect(explainScore(sc)).toMatch(/set by keith: Met the owner/);
    overridePriority(s, ids["acme"]!, null, "", "keith", T);
    expect(priorityOf(s.scores.find((x) => x.companyId === ids["acme"])!)).toBe(
      "needs_research",
    );
  });
});

describe("H4/H5 drafts and workflow", () => {
  function ready() {
    const { s, ids } = loaded();
    // Test fixture: stands in for a legal reviewer having cleared emailing items. No reviewer exists in reality.
    s.settings = {
      postalAddress: "1 Test Way, Buffalo, NY 14201",
      legalCleared: EMAIL_OUTREACH_ITEMS,
    };
    const ct = s.contacts.find((c) => c.companyId === ids["acme"])!;
    return { s, ids, ct };
  }

  it("composes a general first message with no unverified claim, and includes the CAN-SPAM placeholders", () => {
    const { s, ids, ct } = ready();
    const d = composeOutreach({
      kind: "initial_intro",
      allowed: [],
      company: s.companies.find((c) => c.id === ids["acme"])!,
      contact: ct,
      senderName: "Keith Herman",
      senderTitle: "founder of HSCS",
    });
    expect(d.body).toContain("Hello Pat,");
    expect(d.body).toContain("{{postal_address}}");
    expect(d.body).toContain("{{unsubscribe_link}}");
    expect(d.body).not.toMatch(/35|trucks/i);
    expect(checkDraft(d.subject, d.body, s.companies[0]!).ok).toBe(true);
  });

  it("blocks an unverified claim, and allows it once a fact is verified", () => {
    const { s, ids } = ready();
    const co = s.companies.find((c) => c.id === ids["acme"])!;
    const body =
      "Hi,\nI saw you run 35 trucks.\n{{postal_address}} {{unsubscribe_link}}";
    expect(checkDraft("s", body, co).problems.join()).toMatch(/35 trucks/);
    co.facts[1] = {
      area: "fleet",
      statement: "Runs 35 trucks per its own site",
      kind: "verified",
      sourceUrl: "https://example.test",
      sourceDate: "2026-12-17",
    };
    expect(checkDraft("s", body, co).ok).toBe(true);
  });

  it("requires the claim, the placeholders, and refuses a duplicate within 30 days", () => {
    const { s, ids, ct } = ready();
    const a = { companyId: ids["acme"]!, contactId: ct.id };
    expect(() => createDraft(s, a, ctx())).toThrow(/Claim this company/);
    claimCompany(s, ids["acme"]!, "hscs_consulting", ctx());
    expect(() => claimCompany(s, ids["acme"]!, "recruitment", ctx())).toThrow(
      /Another division/,
    );
    expect(() =>
      createDraft(s, { ...a, subject: "Hi", body: "no placeholders" }, ctx()),
    ).toThrow(/CAN-SPAM/);
    const id = createDraft(s, a, ctx());
    expect(() => createDraft(s, a, ctx())).toThrow(/waiting/);
    decideDraft(s, id, false, ctx(), "wrong person");
    // A rejected draft does not block a better one.
    expect(() => createDraft(s, a, ctx())).not.toThrow();
  });

  it("only a named person approves, and a suppressed contact cannot be drafted or sent", () => {
    const { s, ids, ct } = ready();
    claimCompany(s, ids["acme"]!, "hscs_consulting", ctx());
    const id = createDraft(s, { companyId: ids["acme"]!, contactId: ct.id }, ctx());
    expect(() => decideDraft(s, id, true, ctx("system"))).toThrow(/named person/);
    expect(() => prepareForSending(s, id)).toThrow(/approved/);
    decideDraft(s, id, true, ctx("keith"));
    expect(s.drafts[0]).toMatchObject({ status: "approved", decidedBy: "keith" });
    recordUnsubscribe(s, ct.email!, "replied stop", ctx());
    expect(s.drafts[0]).toMatchObject({
      status: "rejected",
      decidedBy: "system",
      rejectReason: "Contact unsubscribed",
    });
    expect(() => prepareForSending(s, id)).toThrow();
    expect(() =>
      createDraft(s, { companyId: ids["acme"]!, contactId: ct.id }, ctx()),
    ).toThrow(/suppression/);
  });

  it("prepares text only with a postal address, and marking sent schedules the follow-up", () => {
    const { s, ids, ct } = ready();
    claimCompany(s, ids["acme"]!, "hscs_consulting", ctx());
    const id = createDraft(s, { companyId: ids["acme"]!, contactId: ct.id }, ctx());
    decideDraft(s, id, true, ctx());
    const noAddr = { ...s, settings: {} };
    expect(() => prepareForSending(noAddr, id)).toThrow(/postal address/);
    const out = prepareForSending(s, id);
    expect(out.to).toBe("pat@acmefreight.example");
    expect(out.body).toContain("1 Test Way");
    expect(out.body).not.toContain("{{");
    markSent(s, id, 5, ctx(), "from my mailbox");
    expect(s.drafts[0]!.status).toBe("sent");
    expect(s.followUps[0]!.due).toBe("2026-12-22");
    expect(() => markSent(s, id, 5, ctx())).toThrow(/approved/);
    clock.t += 6 * DAY;
    expect(dailyActions(s, "2026-12-23").map((a) => a.kind)).toContain("follow_up");
    completeFollowUp(s, s.followUps[0]!.id, ctx());
    expect(dailyActions(s, "2026-12-23").map((a) => a.kind)).not.toContain("follow_up");
    logReply(s, ids["acme"]!, "asked for the outline", ctx());
    expect(funnel(s)).toMatchObject({ sent: 1, replies: 1, suppressed: 0 });
    clock.t -= 6 * DAY;
  });

  it("the daily list holds only real items: research is separate from outreach-ready, contacted and excluded firms drop out", () => {
    const { s, ids } = ready();
    expect(dailyActions(s, "2026-12-17")).toEqual([]);
    scoreAll(s, new Date(clock.t));
    expect(dailyActions(s, "2026-12-17").every((x) => x.kind === "research")).toBe(
      true,
    );
    verifyFact(s, ids["acme"]!, 2, "https://example.test/x", ctx());
    scoreAll(s, new Date(clock.t));
    const a = dailyActions(s, "2026-12-17");
    expect(a.find((x) => x.kind === "top_prospect")).toMatchObject({
      companyId: ids["acme"],
    });
    disqualify(s, ids["acme"]!, "Not freight", ctx());
    expect(dailyActions(s, "2026-12-17").some((x) => x.companyId === ids["acme"])).toBe(
      false,
    );
  });

  it("every state change leaves an audit event naming who did it", () => {
    const { s, ids, ct } = ready();
    claimCompany(s, ids["acme"]!, "hscs_consulting", ctx("keith"));
    const id = createDraft(
      s,
      { companyId: ids["acme"]!, contactId: ct.id },
      ctx("keith"),
    );
    decideDraft(s, id, true, ctx("keith"));
    const types = s.events.map((e) => e.type);
    expect(types).toEqual(
      expect.arrayContaining([
        "company_imported",
        "claimed",
        "draft_created",
        "draft_approved",
      ]),
    );
    expect(s.events.every((e) => e.actor && e.at)).toBe(true);
  });
});
