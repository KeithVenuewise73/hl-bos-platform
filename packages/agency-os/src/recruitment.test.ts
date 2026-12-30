import { describe, expect, it } from "vitest";

import {
  DatabaseAgencyRepository,
  SCHEDULES,
  advance,
  claimCompany,
  createDraft,
  emptyState,
  endEmployment,
  importRecruitCsv,
  raiseInvoice,
  reached,
  recruitQueueCsv,
  recruitmentReadiness,
  refer,
  settleInvoice,
  simRevenue,
  verifyHiring,
  type AgencyRpc,
  type Ctx,
  type SimOrder,
  type SimPlacement,
  type SimRevenue,
} from "./index.ts";

const ctx = (): Ctx => {
  let n = 0;
  return {
    now: () => new Date("2026-12-30T12:00:00Z"),
    newId: () => `r${++n}`,
    actor: "test",
  };
};

const HEAD =
  "company,dot_number,city,state,power_units,source_url,source_date,hiring_evidence_url,hiring_evidence_date,status";
const row = (name: string, dot: string, extra = ",,employer_confirmed") =>
  `${name},${dot},Sample,NY,12,https://example.test/${dot},2026-12-30,${extra}`;
const csv = (...rows: string[]) => [HEAD, ...rows].join("\n");

describe("recruitment research queue", () => {
  it("never imports a carrier as verified, whatever the file claims", () => {
    const s = emptyState();
    const r = importRecruitCsv(
      s,
      csv(
        row(
          "Sample Freight LLC",
          "111",
          "https://example.test/jobs,2026-12-29,employer_confirmed",
        ),
      ),
      ctx(),
    );
    expect(r.added).toBe(1);
    expect(r.ignoredColumns).toEqual(["status"]);
    const rec = Object.values(s.recruiting!)[0]!;
    expect(rec).toMatchObject({
      status: "identified",
      confidence: "low",
      jobOrder: "none",
    });
    expect(s.companies[0]!.facts.every((f) => f.kind === "inferred")).toBe(true);
  });

  it("deduplicates by DOT number and refuses bad rows", () => {
    const s = emptyState();
    const c = ctx();
    const file = csv(
      row("Sample Freight LLC", "111"),
      row("Sample Freight", "0111"),
      row("Bad Dot", "ABC"),
      "No Link,222,Sample,NY,3,http://example.test,2026-12-30,,,",
    );
    const r = importRecruitCsv(s, file, c);
    expect([r.added, r.alreadyQueued, r.skipped.length]).toEqual([1, 1, 2]);
    expect(importRecruitCsv(s, file, c).added).toBe(0);
    expect(s.companies).toHaveLength(1);
  });

  it("keeps the consulting lane out, and leaves a consulting account where it is", () => {
    const s = emptyState();
    const c = ctx();
    importRecruitCsv(s, csv(row("Sample Freight LLC", "111")), c);
    const id = s.companies[0]!.id;
    expect(() => claimCompany(s, id, "hscs_consulting", c)).toThrow(/already holds/);
    s.contacts.push({ id: "ct", companyId: id, email: "a@example.test" });
    expect(() => createDraft(s, { companyId: id, contactId: "ct" }, c)).toThrow(
      /Claim this company/,
    );
    s.companies[0]!.claimedBy = "hscs_consulting";
    delete s.recruiting![id];
    expect(
      importRecruitCsv(s, csv(row("Sample Freight LLC", "111")), c).heldElsewhere,
    ).toHaveLength(1);
    expect(s.companies[0]!.claimedBy).toBe("hscs_consulting");
  });

  it("stays blocked by the legal hold", () => {
    const s = emptyState();
    const c = ctx();
    importRecruitCsv(s, csv(row("Sample Freight LLC", "111")), c);
    const id = s.companies[0]!.id;
    verifyHiring(s, id, "https://example.test/careers", c);
    const r = recruitmentReadiness(s);
    expect(r).toMatchObject({
      canLaunch: false,
      queued: 1,
      hiringVerified: 1,
      employerConfirmed: 0,
    });
    expect(r.gates.some((g) => g.state === "blocked")).toBe(true);
  });

  it("exports without spreadsheet formulas", () => {
    const s = emptyState();
    importRecruitCsv(s, csv(row('"=HYPERLINK(1)"', "111")), ctx());
    expect(recruitQueueCsv(s)).toContain("'=HYPERLINK(1),111");
  });

  it("is saved per workspace through the repository", async () => {
    const saved = new Map<string, { version: number; state: unknown }>();
    const rpc: AgencyRpc = (fn, args) => {
      const key = args["p_tenant"] as string;
      const cur = saved.get(key) ?? { version: 0, state: null };
      if (fn === "load_state") return Promise.resolve({ data: cur, error: null });
      saved.set(key, {
        version: cur.version + 1,
        state: structuredClone(args["p_state"]),
      });
      return Promise.resolve({ data: cur.version + 1, error: null });
    };
    const a = new DatabaseAgencyRepository("a", rpc);
    const s = await a.load();
    importRecruitCsv(s, csv(row("Sample Freight LLC", "111")), ctx());
    await a.save(s);
    expect(
      (await new DatabaseAgencyRepository("b", rpc).load()).recruiting,
    ).toBeUndefined();
    expect(
      Object.keys((await new DatabaseAgencyRepository("a", rpc).load()).recruiting!),
    ).toHaveLength(1);
  });
});

const order: SimOrder = {
  carrierDot: "111",
  bonaFide: true,
  approved: true,
  feeAgreementSigned: true,
};
const [current, alternative] = [SCHEDULES[0]!, SCHEDULES[1]!];

function started(book: SimPlacement[], token = "TEST-0001", schedule = current) {
  const p = refer(book, order, token, schedule, "2027-01-04");
  for (const step of ["screened", "interviewed", "offered", "started"] as const)
    advance(p, step, "2027-01-10");
  return p;
}

describe("test-only placement milestones", () => {
  it("refuses real-looking candidates, unapproved orders, duplicates and skipped steps", () => {
    const book: SimPlacement[] = [];
    expect(() => refer(book, order, "jane.doe", current, "2027-01-04")).toThrow(
      /synthetic/,
    );
    expect(() =>
      refer(book, { ...order, approved: false }, "TEST-0001", current, "2027-01-04"),
    ).toThrow(/job order/);
    const p = refer(book, order, "TEST-0001", current, "2027-01-04");
    expect(() => refer(book, order, "TEST-0001", current, "2027-01-05")).toThrow(
      /already referred/,
    );
    expect(() => advance(p, "offered", "2027-01-05")).toThrow(/interviewed first/);
    expect(() => advance(p, "screened", "2027-01-01")).toThrow(/before/);
  });

  it("meets retention on the due day only if still employed", () => {
    const p = started([], "TEST-0002", alternative);
    expect(reached(p, "retention_30", "2027-02-08")).toBe(false);
    expect(reached(p, "retention_30", "2027-02-09")).toBe(true);
    endEmployment(p, "2027-02-20");
    expect(reached(p, "retention_30", "2027-06-01")).toBe(true);
    expect(reached(p, "retention_90", "2027-06-01")).toBe(false);
    expect(() => raiseInvoice(p, "retention_90", "2027-06-01")).toThrow(
      /not been reached/,
    );
  });

  it("counts each milestone once across buckets and never invoices twice", () => {
    const book: SimPlacement[] = [];
    const p = started(book);
    const total = (r: SimRevenue) =>
      r.potentialCents +
      r.contractedCents +
      r.earnedCents +
      r.invoicedCents +
      r.receivedCents +
      r.refundedCents;
    raiseInvoice(p, "activation", "2027-01-10");
    expect(() => raiseInvoice(p, "activation", "2027-01-10")).toThrow(/already/);
    settleInvoice(p, "activation", "paid");
    raiseInvoice(p, "start", "2027-01-10");
    let r = simRevenue(book, "2027-01-10");
    expect(r).toMatchObject({
      receivedCents: 50_000,
      invoicedCents: 100_000,
      contractedCents: 50_000,
    });
    expect(total(r)).toBe(200_000);
    settleInvoice(p, "activation", "refunded");
    settleInvoice(p, "start", "void");
    expect(() => settleInvoice(p, "start", "paid")).toThrow(/Cannot move/);
    r = simRevenue(book, "2027-03-01");
    expect(r).toMatchObject({
      refundedCents: 50_000,
      earnedCents: 50_000,
      receivedCents: 0,
    });
  });
});
