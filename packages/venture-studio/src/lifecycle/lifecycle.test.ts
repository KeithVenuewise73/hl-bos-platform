/**
 * End to end: research -> grades -> prospectus -> CEO decision -> Factory -> tests -> catalog -> Agency -> revenue.
 * Real files, real git, real child-process tests. The approval is of the NONPRODUCTION fixture only.
 *
 * Set LIFECYCLE_EVIDENCE=<folder> to keep the prospectuses and a run report.
 */
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  MemoryRepository,
  emptyState,
  forecast,
  productFinancials,
  recordExpense,
  recordRevenue,
  recordChurn,
  type Ctx,
} from "@hl-bos/agency-os";

import { parseProducts, mergeProducts } from "./commercial";
import { runCycle, type CycleOptions } from "./cycle";
import { currentProspectus, decide } from "./decision";
import { processJob } from "./factory";
import { gradeCommercial } from "./grading";
import { OPPORTUNITIES, TEST_FIXTURE } from "./opportunities";
import { releaseProduct } from "./release";
import { renderProspectus } from "./render";
import { validateSpec } from "./spec";
import { FileLifecycleRepository } from "./store";

const repoRoot = path.resolve(fileURLToPath(import.meta.url), "../../../../..");
let tmp: string;
let opts: CycleOptions;
let lifecycle: FileLifecycleRepository;
const agency = new MemoryRepository({
  ...emptyState(),
  companies: [
    {
      id: "test-co",
      legalName: "TEST Transportation Co",
      identifiers: [],
      facts: [],
      source: "test",
      importedAt: "2026-01-01",
    },
  ],
});

beforeAll(async () => {
  tmp = await mkdtemp(path.join(tmpdir(), "lifecycle-"));
  lifecycle = new FileLifecycleRepository(path.join(tmp, "data"));
  opts = {
    lifecycle,
    agency,
    repoRoot,
    homehuddleRoot: path.join(repoRoot, "..", "homehuddle"),
    researchDir: path.join(repoRoot, ".hlbos", "commercial"),
    workspaceRoot: path.join(tmp, "factory"),
    catalogFile: path.join(tmp, "production-catalog.json"),
    marketingDir: path.join(tmp, "marketing"),
    definitions: [...OPPORTUNITIES, TEST_FIXTURE],
    newId: () => randomUUID(),
  };
});
afterAll(() => rm(tmp, { recursive: true, force: true }));

describe("research records", () => {
  it("rejects anything without a source and never keeps an unsourced price", () => {
    const r = parseProducts(
      [
        { name: "No source", category: "x" },
        {
          name: "A",
          category: "x",
          sources: [{ url: "https://a.example" }],
          pricing: [{ amountUsd: 5, unit: "per_month" }],
        },
      ],
      "2026-12-23",
    );
    expect(r.rejected).toHaveLength(1);
    expect(r.products[0]?.pricing[0]?.amountUsd).toBeNull();
    const twice = mergeProducts(r.products, r.products);
    expect(twice.products).toHaveLength(1);
    expect(twice.added + twice.updated).toBe(0);
  });

  it("does not score what has no evidence", () => {
    const g = gradeCommercial([], ["a"]);
    expect(g.score).toBeNull();
    expect(g.complete).toBe(false);
  });

  it("refuses a specification that could inject code", () => {
    expect(
      validateSpec({
        slug: "ok-name",
        title: "Ok name",
        custom: [],
        entities: [{ name: "a'); process.exit(", features: [], fields: [] }],
      }).length,
    ).toBeGreaterThan(0);
  });
});

describe("the whole lifecycle", () => {
  it("discovers, grades and writes prospectuses, and starts no build by itself", async () => {
    const r = await runCycle(opts);
    expect(r.errors).toEqual([]);
    const s = await lifecycle.load();
    const count = (c: string) => s.products.filter((p) => p.category === c).length;
    expect(
      count("fleet_management") +
        count("sports_management") +
        count("appointment_scheduling"),
    ).toBeGreaterThanOrEqual(50);
    expect(
      count("consumer_productivity") + count("consumer_wellbeing"),
    ).toBeGreaterThanOrEqual(50);
    expect(r.prospectusesWritten).toBe(OPPORTUNITIES.length + 1);
    expect(s.jobs).toEqual([]);
    // Incomplete evidence never yields an unconditional recommendation.
    for (const p of s.prospectuses)
      if (Object.values(p.grades).some((g) => !g.complete))
        expect(p.qualification).not.toBe("full");

    const again = await runCycle(opts);
    expect(again.productsAdded).toBe(0);
    expect(again.prospectusesWritten).toBe(0);
  });

  it("only the CEO can approve, and only what was read", async () => {
    const s = await lifecycle.load();
    const p = currentProspectus(s, TEST_FIXTURE.key)!;
    const base = {
      key: TEST_FIXTURE.key,
      decision: "approve" as const,
      prospectusHash: p.hash,
    };
    expect(() => decide(s, { ...base, by: "research" }, ["keith"], new Date())).toThrow(
      /CEO/,
    );
    expect(() =>
      decide(
        s,
        { ...base, by: "keith", prospectusHash: "stale" },
        ["keith"],
        new Date(),
      ),
    ).toThrow(/changed/);
    expect(s.jobs).toEqual([]);
    const first = decide(
      s,
      { ...base, by: "keith", note: "Nonproduction test" },
      ["keith"],
      new Date(),
    );
    const second = decide(s, { ...base, by: "keith" }, ["keith"], new Date());
    expect(second.jobId).toBe(first.jobId);
    expect(s.jobs).toHaveLength(1);
    await lifecycle.save(s);
  });

  it.each(["reject", "defer", "research", "revisions"] as const)(
    "a later %s stops an approved build that has not been released",
    async (later) => {
      const s = structuredClone(await lifecycle.load());
      const p = currentProspectus(s, TEST_FIXTURE.key)!;
      const base = { key: p.key, prospectusHash: p.hash, by: "keith" };
      s.decisions = [];
      s.jobs = [];
      const { jobId } = decide(
        s,
        { ...base, decision: "approve" },
        ["keith"],
        new Date(),
      );
      const out = decide(s, { ...base, decision: later }, ["keith"], new Date());
      expect(out.message).toContain("The build was stopped.");
      expect(s.jobs.find((j) => j.id === jobId)?.status).toBe("failed");
      const again = decide(s, { ...base, decision: "approve" }, ["keith"], new Date());
      expect(again.jobId).not.toBe(jobId);
    },
  );

  it("resumes an interrupted build, tests it, releases it and hands it to the Agency", async () => {
    const jobId = (await lifecycle.load()).jobs[0]!.id;
    const interrupted = await processJob(lifecycle, jobId, {
      workspaceRoot: opts.workspaceRoot,
      beforeStep: (step) => {
        if (step === "unit_tests") throw new Error("Simulated power cut.");
      },
    });
    expect(interrupted.status).toBe("queued");

    const r = await runCycle(opts);
    expect(r.errors).toEqual([]);
    expect(r.released).toEqual([TEST_FIXTURE.key]);
    const job = (await lifecycle.load()).jobs[0]!;
    expect(job.status).toBe("released");
    // Steps that passed before the interruption were not run twice.
    expect(job.steps.filter((x) => x.step === "assemble")).toHaveLength(1);
    expect(
      job.steps.find((x) => x.step === "unit_tests" && x.status === "passed")?.detail,
    ).toMatch(/passed, 0 failed/);
    const log = execFileSync("git", ["log", "--oneline", job.branch!], {
      cwd: job.workspace,
    }).toString();
    expect(log).toContain("Factory build");

    // Registered once, beside the test data, not in the real catalog.
    const cat = JSON.parse(
      await readFile(
        path.join(opts.workspaceRoot, "nonproduction-catalog.json"),
        "utf8",
      ),
    ) as { metrics: Record<string, string> }[];
    expect(cat).toHaveLength(1);
    expect(cat[0]?.metrics["commerciallyAvailable"]).toBe("no");
    await expect(readFile(opts.catalogFile, "utf8")).rejects.toThrow();

    await releaseProduct(jobId, {
      lifecycle,
      agency,
      catalogFile: path.join(opts.workspaceRoot, "nonproduction-catalog.json"),
      marketingDir: opts.marketingDir,
      newId: () => randomUUID(),
    });
    const a = await agency.load();
    expect(a.productOffers).toHaveLength(1);
    expect(a.opportunities).toHaveLength(1);
    expect(a.drafts).toEqual([]);
  });

  it("tracks test money without counting anything that was not collected", async () => {
    const a = await agency.load();
    const c: Ctx = { now: () => new Date(), newId: () => randomUUID(), actor: "test" };
    const id = a.opportunities![0]!.id;
    const money = (
      kind: "contracted" | "invoiced" | "received",
      amountCents: number,
      ref: string,
    ) =>
      recordRevenue(
        a,
        {
          opportunityId: id,
          kind,
          billing: "subscription",
          amountCents,
          platform: "agency_os",
          ref,
        },
        c,
      );
    money("contracted", 1000, "TEST-1");
    money("invoiced", 1000, "TEST-1");
    let f = productFinancials(a, TEST_FIXTURE.key);
    expect([
      f.contractedCents,
      f.invoicedCents,
      f.collectedCents,
      f.profitCents,
    ]).toEqual([1000, 1000, 0, 0]);
    expect(forecast(a).invoicedCents).toBe(1000);
    money("received", 1000, "TEST-1");
    recordExpense(
      a,
      {
        productKey: TEST_FIXTURE.key,
        kind: "development",
        amountCents: 60000,
        ref: "TEST-DEV",
      },
      c,
    );
    f = productFinancials(a, TEST_FIXTURE.key);
    expect(f.collectedCents).toBe(1000);
    expect(f.mrrCents).toBe(1000);
    expect(f.profitCents).toBe(-59000);
    recordChurn(a, id, c);
    expect(productFinancials(a, TEST_FIXTURE.key).activeCustomers).toBe(0);
    await agency.save(a);
  });

  it("never calls a partly built product complete", async () => {
    const s = await lifecycle.load();
    const p = currentProspectus(s, "small-fleet-shop-dvir")!;
    // A copy of the state: this stands in for an approval without recording one for a real product.
    const copy = new FileLifecycleRepository(path.join(tmp, "copy"));
    const { jobId } = decide(
      s,
      { key: p.key, decision: "approve", by: "keith", prospectusHash: p.hash },
      ["keith"],
      new Date(),
    );
    await copy.save(s);
    const job = await processJob(copy, jobId!, {
      workspaceRoot: path.join(tmp, "partial"),
    });
    expect(job.status).toBe("needs_development");
    expect(job.issues[0]).toMatch(/mobile_app/);
    await expect(
      releaseProduct(jobId!, {
        lifecycle: copy,
        agency,
        catalogFile: opts.catalogFile,
        marketingDir: opts.marketingDir,
        newId: () => randomUUID(),
      }),
    ).rejects.toThrow(/release validation/);
  });

  it("refuses to build a prospectus that was altered after approval", async () => {
    const s = await lifecycle.load();
    const p = currentProspectus(s, "youth-team-hub")!;
    const copy = new FileLifecycleRepository(path.join(tmp, "tampered"));
    const { jobId } = decide(
      s,
      { key: p.key, decision: "approve", by: "keith", prospectusHash: p.hash },
      ["keith"],
      new Date(),
    );
    currentProspectus(s, p.key)!.def.requiredFeatures = ["work_orders"];
    await copy.save(s);
    const job = await processJob(copy, jobId!, {
      workspaceRoot: path.join(tmp, "never"),
    });
    expect(job.status).toBe("failed");
    expect(job.issues[0]).toMatch(/No matching CEO approval/);
  });

  it("keeps the evidence when asked", async () => {
    const out = process.env["LIFECYCLE_EVIDENCE"];
    if (!out) return;
    const dir = path.resolve(repoRoot, out);
    await mkdir(path.join(dir, "prospectuses"), { recursive: true });
    const s = await lifecycle.load();
    const latest = [...new Map(s.prospectuses.map((p) => [p.key, p])).values()];
    for (const p of latest)
      await writeFile(
        path.join(dir, "prospectuses", `${p.key}.md`),
        renderProspectus(p),
      );
    const job = s.jobs.find((j) => j.nonproduction)!;
    const g = (x: { score: number | null; complete: boolean }) =>
      `${x.score ?? "-"}${x.complete ? "" : "*"}`;
    await writeFile(
      path.join(dir, "RUN.md"),
      `# Lifecycle test run\n\nProducts on record: ${s.products.length}\n\n` +
        `| Opportunity | Quality | Fit | Feasibility | Commercial | Action | Qualified | Tier |\n|---|---|---|---|---|---|---|---|\n` +
        latest
          .map(
            (p) =>
              `| ${p.name} | ${g(p.grades.quality)} | ${g(p.grades.fit)} | ${g(p.grades.feasibility)} | ${g(p.grades.commercial)} | ${p.action} | ${p.qualification} | ${p.tier} |`,
          )
          .join("\n") +
        `\n\n\\* incomplete grade\n\n## Factory run on the nonproduction fixture\n\nStatus: ${job.status}; commit ${job.commit}; branch ${job.branch}\n\n` +
        job.steps
          .map(
            (x) =>
              `- ${x.step} (attempt ${x.attempt}): ${x.status}. ${x.detail.split("\n")[0]}`,
          )
          .join("\n") +
        "\n",
    );
  });
});
