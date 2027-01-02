import { describe, it, expect } from "vitest";
import { fileURLToPath } from "node:url";
import path from "node:path";

import {
  buildCatalog,
  assetsByKind,
  groupByKind,
  scanRepository,
  completeness,
  metrics,
  search,
  neighborhood,
  referencedIds,
} from "./index";
import type { AssetKind, Maturity, ReuseFlag, RelationKind } from "./types";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);

const VALID_KINDS = new Set<AssetKind>([
  "product",
  "application",
  "module",
  "package",
  "shared_service",
  "ai_capability",
  "api",
  "repository",
  "database",
  "workflow",
  "edge_function",
  "industry_solution",
  "business_capability",
]);
const VALID_REUSE = new Set<ReuseFlag>([
  "reusable",
  "internal_only",
  "commercial",
  "requires_refactor",
  "requires_documentation",
  "requires_testing",
  "deprecated",
]);
const VALID_MATURITY = new Set<Maturity>([
  "live",
  "built_undeployed",
  "prototype",
  "reference",
  "dormant",
  "legacy",
  "planned",
]);
const VALID_RELATIONS = new Set<RelationKind>([
  "uses",
  "depends_on",
  "provides",
  "consumes",
  "extends",
  "owned_by",
  "referenced_by",
  "replaced_by",
  "successor",
  "deprecated",
]);

describe("registry integrity", () => {
  const catalog = buildCatalog();
  const ids = new Set(catalog.assets.map((a) => a.id));

  it("has a substantial, non-trivial catalog", () => {
    expect(catalog.assets.length).toBeGreaterThan(80);
  });

  it("has unique asset ids", () => {
    expect(ids.size).toBe(catalog.assets.length);
  });

  it("uses only valid kinds, reuse flags, maturities and relation kinds", () => {
    for (const a of catalog.assets) {
      expect(VALID_KINDS.has(a.kind), `kind ${a.kind} on ${a.id}`).toBe(true);
      expect(VALID_MATURITY.has(a.maturity), `maturity on ${a.id}`).toBe(true);
      expect(a.reuse.length, `reuse flags on ${a.id}`).toBeGreaterThan(0);
      for (const f of a.reuse)
        expect(VALID_REUSE.has(f), `reuse ${f} on ${a.id}`).toBe(true);
      for (const r of a.relationships)
        expect(VALID_RELATIONS.has(r.kind), `relation ${r.kind} on ${a.id}`).toBe(true);
    }
  });

  it("has no dangling relationships (every target exists)", () => {
    const dangling: string[] = [];
    for (const target of referencedIds(catalog)) {
      if (!ids.has(target)) dangling.push(target);
    }
    expect(dangling, `dangling targets: ${dangling.join(", ")}`).toEqual([]);
  });

  it("registers the 28 application databases and 13 edge functions", () => {
    // 20th: `highlight` (migration 0049, HighlightAI Football).
    // 22nd: `hype` (migration 0051, 5-Star Hype Video), unapplied.
    // 23rd: `jerseysort` (migration 0052, JerseySort AI), unapplied.
    // 24th: `gallery` (migration 0053, team galleries online), unapplied,
    // with its 11th edge function, team-gallery.
    // 25th and 26th: `review` (migrations 0055 + 0057, photo review) and `site`
    // (migration 0056, website page switches), unapplied, with the 12th edge
    // function, media-review.
    expect(assetsByKind(catalog, "database").length).toBe(28);
    expect(assetsByKind(catalog, "edge_function").length).toBe(13);
  });

  it("groups only non-empty kinds", () => {
    for (const g of groupByKind(catalog)) expect(g.assets.length).toBeGreaterThan(0);
  });
});

describe("repository scan (ground truth)", () => {
  it("discovers the real schemas, functions, apps and packages", async () => {
    const inv = await scanRepository(REPO_ROOT);
    expect(inv.schemas.length).toBe(26);
    expect(inv.schemas).toContain("hype");
    expect(inv.schemas).toContain("barberos");
    expect(inv.schemas).toContain("transform_audit");
    expect(inv.schemas).toContain("hlvs");
    expect(inv.schemas).toContain("highlight");
    expect(inv.schemas).toContain("social");
    expect(inv.schemas).toContain("barberos");
    expect(inv.schemas).toContain("transform_audit");
    expect(inv.schemas).toContain("bti");
    expect(inv.schemas).toContain("intake");
    expect(inv.tables).toBeGreaterThanOrEqual(120);
    // 45 migration files on disk: 0029 (venture-studio foundation) + 0030 (CEO
    // Notebook — written, UNAPPLIED pending CEO approval) + 0031 (Business
    // Transformation intake — written, UNAPPLIED pending CEO approval) + 0032
    // (discovery metadata) + 0033 (intelligence layer) + 0034 (Level-1 triage)
    // + 0035 (portfolio building) + 0036 (rising / observations) + 0037 (pain
    // clustering) + 0038 (analysis levels) — those six additive and applied to
    // production under CEO approval — plus 0039 (provable intelligence gate)
    // and 0040 (pain source_url whitespace) — all applied to production under
    // CEO approval — plus 0041 (source-neutral pain/need discovery), 0042
    // (GitHub pain evidence backfill), 0043 + 0044 (capability intelligence and
    // its generated extraction) and 0045 (pain portfolio reframed to name its
    // population), applied under the Phase A / B / H approval — plus 0046
    // (HL Social publishing, Phase 1: owned-channel publishing with an
    // approval gate, per-target fan-out and an append-only attempt log),
    // APPLIED to canonical production on 2026-08-26 under CEO approval, with
    // 0047 (forward-repair pinning search_path on
    // social.deny_attempt_mutation — the post-apply advisor check caught it
    // and the local suite had not).
    // Plus 0048 (ats — ATS Resume Optimizer), written and verified against a
    // local PostgreSQL 16 (17 tables, RLS enabled and forced, 68 policies, the
    // anti-fabrication CHECK constraints exercised), UNAPPLIED to any project.
    // Plus 0049 (highlight — HighlightAI Football), 23 tables, written and
    // verified from empty against a local PostgreSQL 16.13, UNAPPLIED to any
    // project.
    // Plus 0050 (sceneflow) and 0051 (hype — 5-Star Hype Video), both verified
    // against a local PostgreSQL 16 and UNAPPLIED to any project.
    // Plus 0052 (jerseysort — JerseySort AI), 0053 (gallery — team galleries
    // online) and 0054 (the gallery service's keys: generated by the database,
    // the publisher registered by fingerprint), verified against a local
    // PostgreSQL 16 and UNAPPLIED to any project.
    // Plus 0055-0057 (photo review, website page switches, publishing approved photos),
    // applied to canonical production under the owner's approval, and 0058 (posting
    // approved photos to the owner's Instagram and Facebook) and 0059 (a large copy of
    // each photo, offered as a download) and 0060 (short video clips beside the photos) and 0061
    // (the photo shop; unapplied to any project), and 0062-0068 (Agency OS database foundation;
    // verified on a disposable branch only, unapplied to production), and 0069 (AI budget
    // reservations; written and tested locally, unapplied to any project), and 0070 (product
    // lifecycle state; written and tested locally, unapplied to any project).
    // Plus BarberOS 0071-0073 and the 14 applied BarberOS files, then 0074-0078 (commercial
    // modules, internal message queue, SalonOS) and 0079 (BarberOS reschedule and safe retry);
    // 0071-0079 UNAPPLIED by this repository. 0080-0081 (SalonOS fixes and public API) too.
    // 0082 (SalonOS staff logins), 0083 and 0084 (staff invitations) are written and UNAPPLIED.
    expect(inv.migrations.length).toBe(98);
    expect(inv.edgeFunctions).toContain("ai-gateway");
    // The one function meant to be deployed, and the only unauthenticated one.
    expect(inv.edgeFunctions).toContain("site");
    expect(inv.edgeFunctions).not.toContain("tests");
    expect(inv.apps).toEqual(
      expect.arrayContaining(["control-center", "hl-bti", "hl-bti-alpha"]),
    );
    expect(inv.packages).toEqual(
      expect.arrayContaining(["config", "bti-engine", "catalog"]),
    );
    expect(inv.testFiles).toBeGreaterThan(0);
  });
});

describe("completeness (registry reconciled against scan)", () => {
  it("reports 100% for every discoverable kind — everything on disk is registered", async () => {
    const catalog = buildCatalog();
    const inv = await scanRepository(REPO_ROOT);
    const report = completeness(catalog, inv);
    for (const k of report.byKind) {
      expect(
        k.pct,
        `${k.kind} completeness (unregistered: ${k.unregistered.join(",")})`,
      ).toBe(100);
      expect(k.unregistered).toEqual([]);
    }
    expect(report.overallPct).toBe(100);
  });
});

describe("executive metrics", () => {
  it("counts headline tiles from the catalog", async () => {
    const catalog = buildCatalog();
    const inv = await scanRepository(REPO_ROOT);
    const m = metrics(catalog, completeness(catalog, inv));
    expect(m.databases).toBe(28);
    expect(m.edgeFunctions).toBe(13);
    expect(m.sharedServices).toBeGreaterThanOrEqual(12);
    expect(m.products).toBeGreaterThanOrEqual(3);
    expect(m.reusableAssets).toBeGreaterThan(0);
    expect(m.reusePct).toBeGreaterThan(0);
    expect(m.catalogCompletionPct).toBe(100);
    expect(["green", "yellow", "red", "unknown"]).toContain(m.enterpriseHealth);
  });
});

describe("global search", () => {
  const catalog = buildCatalog();

  it("returns nothing for an empty query", () => {
    expect(search(catalog, "   ")).toEqual([]);
  });

  it("finds Stripe via the billing webhook and surfaces related assets", () => {
    const hits = search(catalog, "stripe");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.some((h) => h.asset.id === "fn.billing-webhook")).toBe(true);
    const top = hits[0]!;
    expect(top.related.length).toBeGreaterThan(0);
  });

  it("finds communications for 'notification'-adjacent terms", () => {
    expect(
      search(catalog, "communications").some((h) => h.asset.id.includes("comms")),
    ).toBe(true);
  });

  it("finds authentication/identity", () => {
    expect(
      search(catalog, "identity").some((h) => h.asset.kind === "shared_service"),
    ).toBe(true);
  });
});

describe("relationship graph", () => {
  const catalog = buildCatalog();

  it("derives incoming edges (used-by) for a shared service", () => {
    const n = neighborhood(catalog, "svc.identity");
    expect(n.incoming.length).toBeGreaterThan(0);
    expect(n.incoming.some((e) => e.inverseLabel === "used by")).toBe(true);
  });

  it("a product's outgoing edges resolve to real assets", () => {
    const n = neighborhood(catalog, "prod.hl-bti");
    expect(n.outgoing.length).toBeGreaterThan(3);
    for (const r of n.outgoing) {
      expect(catalog.assets.find((a) => a.id === r.to)).toBeTruthy();
    }
  });
});
