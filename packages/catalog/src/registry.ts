/**
 * THE ENTERPRISE CATALOG REGISTRY — the single source of truth.
 *
 * Every entry here is a real Herman Legacy software asset, verified during the
 * Project Atlas Phase I assessment and cross-checked against the live HL-BOS
 * Core database (2026-07-29). Nothing aspirational is marked `live`; dormant
 * objects are marked `dormant`.
 *
 * Governance: when a repository scan discovers an asset that is not registered
 * here, the catalog reports the gap. New development registers its assets here
 * FIRST — this file, version-controlled and reviewed, is the authority.
 *
 * Evidence base: docs/architecture-audit/hlvs-phase-1-atlas/ and the live
 * catalog census. Legacy assets live in an unreachable project and are marked
 * `legacy` / out of scope.
 */

import type { Asset, Catalog } from "./types";
import { mergeFactoryProducts } from "./factory-products";
import factoryProducts from "./factory-products.json";

const ASSETS: Asset[] = [
  // ======================================================================
  // PRODUCTS
  // ======================================================================
  {
    id: "prod.hl-bos",
    kind: "product",
    name: "HL-BOS",
    summary:
      "The Herman Legacy Business Operating System — the shared, multi-tenant platform every product is assembled from. 27 migrations, 124 tables, 17 schemas, 100% RLS.",
    maturity: "live",
    reuse: ["reusable", "internal_only"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    location: "this repository",
    tags: ["platform", "foundation", "multi-tenant"],
    metrics: { schemas: 17, tables: 124, migrations: 27 },
    relationships: [
      { kind: "provides", to: "svc.identity" },
      { kind: "provides", to: "svc.ai-gateway" },
      { kind: "provides", to: "svc.billing" },
      { kind: "provides", to: "svc.discovery" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "live census 2026-07-29; docs/architecture-audit/hlvs-phase-1-atlas/04",
  },
  {
    id: "prod.hl-bti",
    kind: "product",
    name: "HL-BTI (Business Transformation Intelligence)",
    summary:
      "The first product produced by the HLVS Factory. Assess → blueprint → proposal → implement → ROI, assembled on HL-BOS. Reuses the shared spine wholesale.",
    maturity: "live",
    reuse: ["commercial", "reusable"],
    owner: "HSCS Consulting",
    layer: "HL-BTI",
    location: "apps/hl-bti, bti schema",
    tags: ["consulting", "assessment", "executive"],
    metrics: { tables: 14, tests: "47 db + 11 edge" },
    relationships: [
      { kind: "uses", to: "svc.identity" },
      { kind: "uses", to: "svc.ai-gateway" },
      { kind: "uses", to: "svc.discovery" },
      { kind: "uses", to: "svc.commerce-provisioning" },
      { kind: "uses", to: "svc.billing" },
      { kind: "uses", to: "svc.comms" },
      { kind: "uses", to: "pkg.bti-engine" },
      { kind: "extends", to: "mod.discovery-engine" },
      { kind: "owned_by", to: "prod.hl-bos" },
      { kind: "provides", to: "api.bti-public" },
    ],
    evidence: "apps/hl-bti; migrations 0026-0027; registry.ts",
  },
  {
    id: "prod.visibility-ai",
    kind: "product",
    name: "VisibilityAI",
    summary:
      "Prospect capture → 16-category assessment → Business Growth Score → recommendations. A partial prototype: database and workflow exist; no customer UI or scanning yet.",
    maturity: "prototype",
    reuse: ["commercial", "requires_testing"],
    owner: "Herman Legacy Digital",
    layer: "HL-BOS",
    location: "visibility schema",
    tags: ["assessment", "prospect", "growth-score"],
    metrics: { tables: 8 },
    relationships: [
      { kind: "uses", to: "svc.identity" },
      { kind: "uses", to: "svc.ai-gateway" },
      { kind: "uses", to: "mod.visibility-assessments" },
      { kind: "owned_by", to: "prod.hl-bos" },
    ],
    evidence: "migrations 0014/0017; hlvs-phase-1-atlas/03",
  },
  {
    id: "prod.hlvs-venture-studio",
    kind: "product",
    name: "HLVS Venture Studio (legacy)",
    summary:
      "Live legacy product in the unreachable legacy project (hlvs schema, 59 tables). Preserved, out of scope; its correct patterns were generalized into HL-BOS.",
    maturity: "legacy",
    reuse: ["internal_only", "requires_refactor"],
    owner: "Herman Legacy (legacy)",
    layer: "Legacy",
    location: "legacy project (unreachable)",
    tags: ["legacy", "out-of-scope"],
    relationships: [{ kind: "owned_by", to: "repo.legacy-herman-platform" }],
    evidence: "docs/architecture/current-state-audit.md",
  },
  {
    id: "prod.hscs-government-logistics",
    kind: "product",
    name: "HSCS Government Logistics (legacy)",
    summary:
      "Live legacy product (hscs_glp schema, 74 tables). Its multi-org authorization model was the strongest legacy asset and became the basis for HL-BOS identity.",
    maturity: "legacy",
    reuse: ["internal_only"],
    owner: "Herman Supply Chain Solutions (legacy)",
    layer: "Legacy",
    location: "legacy project (unreachable)",
    tags: ["legacy", "government", "out-of-scope"],
    relationships: [
      { kind: "owned_by", to: "repo.legacy-herman-platform" },
      {
        kind: "replaced_by",
        to: "svc.identity",
        note: "authorization model generalized into identity",
      },
    ],
    evidence: "docs/architecture/current-state-audit.md",
  },
  {
    id: "prod.ai-asset-recovery",
    kind: "product",
    name: "AI Asset Recovery (legacy)",
    summary:
      "Live legacy product with an open cross-tenant security finding (SEC-2). Out of scope and unreachable; the rebuild fixed the class of defect by construction.",
    maturity: "legacy",
    reuse: ["deprecated"],
    owner: "Herman Legacy (legacy)",
    layer: "Legacy",
    location: "legacy project (unreachable)",
    tags: ["legacy", "security-finding", "out-of-scope"],
    relationships: [{ kind: "owned_by", to: "repo.legacy-herman-platform" }],
    evidence: "docs/architecture/current-state-audit.md SEC-2",
  },
  {
    id: "prod.salon-ai",
    kind: "product",
    name: "SalonAI",
    summary:
      "Planned first HL-BOS vertical. No code yet — to be assembled from existing modules via the Factory, not hand-built.",
    maturity: "planned",
    reuse: ["commercial"],
    owner: "Herman Legacy Software Ventures",
    layer: "HL-BOS",
    tags: ["planned", "vertical"],
    relationships: [
      { kind: "uses", to: "ind.salon" },
      { kind: "owned_by", to: "prod.hl-bos" },
    ],
    evidence: "apps/control-center registry.ts (not-started)",
  },

  {
    id: "prod.homehuddle",
    kind: "product",
    name: "HomeHuddle",
    summary:
      "Family sports and events calendar, 'powered by Venuewise'. An external static site in its own repository. Subscription purchase has not been verified end to end.",
    maturity: "live",
    reuse: ["commercial", "requires_testing", "requires_documentation"],
    owner: "Herman Legacy Software Ventures",
    layer: "Legacy",
    location: "KeithVenuewise73/homehuddle (venuewise.net)",
    tags: ["sports", "family", "calendar", "consumer", "subscription"],
    relationships: [],
    evidence:
      "homehuddle repo source and CNAME; app registry key 'homehuddle'. The live URL was not checked when this was registered.",
  },

  // ======================================================================
  // APPLICATIONS
  // ======================================================================
  {
    id: "app.control-center",
    kind: "application",
    name: "CEO Development Control Center",
    summary:
      "The permanent, localhost-only executive console: build/test/merge/approve without a terminal, plain-English failure translation, honest portfolio — and now the Enterprise Catalog.",
    maturity: "live",
    reuse: ["internal_only", "reusable"],
    owner: "CEO / Product Owner",
    layer: "Tooling",
    key: "control-center",
    location: "apps/control-center",
    tags: ["executive", "console", "local-only"],
    relationships: [
      { kind: "consumes", to: "pkg.catalog" },
      { kind: "uses", to: "pkg.presence-scanner" },
      { kind: "uses", to: "pkg.agency-os" },
      { kind: "uses", to: "pkg.ace" },
      { kind: "uses", to: "pkg.site-builder" },
      { kind: "provides", to: "wf.catalog-governance" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "apps/control-center",
  },
  {
    id: "app.sceneflow",
    kind: "application",
    name: "SceneFlow",
    summary:
      "Builds the cast and the moment from the operator's own photographs and composes the instruction on the server from the structured choices — never from a prompt string the browser sent, which would be a way round the safety boundary. A separate app from the Development Control Center on purpose: the console can run git and package managers and so may only listen on localhost, while this runs nothing but the local image worker and can be opened from a phone behind an access code.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "Herman Legacy Software Ventures",
    layer: "HL-BOS",
    key: "sceneflow",
    location: "apps/sceneflow",
    tags: ["sceneflow", "local-first", "private", "safety-gated"],
    relationships: [
      { kind: "uses", to: "pkg.sceneflow" },
      { kind: "uses", to: "mod.sceneflow-local" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "apps/sceneflow; 16 access checks and 16 director checks against the running app; composes instructions only — no image model is connected",
  },
  {
    id: "app.hype-video",
    kind: "application",
    name: "5-Star Hype Video",
    summary:
      "5-Star Sports Media's hype video builder: project, media upload, athlete details, template and tone, then a complete hype package to copy or download. Consent-gated for minors, private by default, stored on the operator's own machine, and every package fact-checked against what the family entered before it is saved.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "Herman Legacy Software Ventures",
    layer: "HL-BOS",
    key: "hype-video",
    location: "apps/hype-video",
    tags: ["hype-video", "sports", "youth", "local-first", "private", "consent-gated"],
    relationships: [
      { kind: "uses", to: "pkg.hype-video" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "apps/hype-video; 46/46 end-to-end browser checks against the running app; renders no video, music or voice — no provider is connected",
  },
  {
    id: "app.jersey-sort",
    kind: "application",
    name: "JerseySort AI",
    summary:
      "Sports photo organization: events, bulk upload with EXIF dates and duplicate refusal, a background analysis queue, jersey-number galleries (one photo filed under every athlete in it, scoreboards kept out), a keyboard-driven review queue, players tied to a number for one team and season, search, filters, favorites, albums and ZIP download of the untouched originals. Organization accounts; stored on the operator's own machine.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "Herman Legacy Software Ventures",
    layer: "HL-BOS",
    key: "jersey-sort",
    location: "apps/jersey-sort",
    tags: [
      "jersey-sort",
      "sports",
      "photos",
      "computer-vision",
      "local-first",
      "private",
    ],
    relationships: [
      { kind: "uses", to: "pkg.jersey-sort" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "apps/jersey-sort; 85/85 end-to-end browser checks against the running app; analysis today is local OCR, not AI — no key is configured",
  },
  {
    id: "app.date-sort",
    kind: "application",
    name: "DateSort",
    summary:
      "Organizes loose camera photos by the day they were taken: scan a folder read-only, read each photo's camera date (EXIF DateTimeOriginal, then CreateDate; Canon CR3 and HEIC by its own metadata readers), label file-time dates as estimates, and show one card per shooting date. Runs on the operator's machine with no account, database, network or AI.",
    maturity: "prototype",
    reuse: ["internal_only"],
    owner: "Herman Legacy Software Ventures",
    layer: "HL-BOS",
    key: "date-sort",
    location: "apps/date-sort",
    tags: ["date-sort", "sports", "photos", "local-first", "read-only"],
    relationships: [
      { kind: "uses", to: "pkg.date-sort" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "apps/date-sort; end-to-end browser checks with every source file fingerprinted before and after each scan; Step 1 of 4 (scan and report)",
  },
  {
    id: "app.game-cut",
    kind: "application",
    name: "Game Cut",
    summary:
      "Turns two whole-game camera recordings into one broadcast-style video that follows the play from one end of the ice to the other, or cuts highlights from a typed list of times using the camera that saw each moment best. Runs on the operator's machine with no account, database or network; the videos are read where they are, never uploaded. Long jobs run in the background and survive closing the page.",
    maturity: "prototype",
    reuse: ["internal_only"],
    owner: "Herman Legacy Software Ventures",
    layer: "HL-BOS",
    key: "game-cut",
    location: "apps/game-cut",
    tags: ["game-cut", "sports", "video", "local-first"],
    relationships: [
      { kind: "uses", to: "pkg.game-cut" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "apps/game-cut; driven in a real browser end to end on made-up two-camera recordings (plan, make, reload, highlights, refusals). NOT yet run on a real game, and the Windows file windows have not been run by CI",
  },
  {
    id: "app.ats-resume-optimizer",
    kind: "application",
    name: "ATS Resume Optimizer",
    summary:
      "Matches a job posting against a candidate's own evidence, scores the fit, and generates a tailored ATS-friendly resume in which every sentence is traceable to a source fact. Unsupported claims cannot reach an exported file — enforced at the point the bytes are written, not by a UI badge.",
    maturity: "built_undeployed",
    reuse: ["commercial", "reusable"],
    owner: "Herman Legacy Software Ventures",
    layer: "HL-BOS",
    key: "ats-resume-optimizer",
    location: "apps/ats-resume-optimizer",
    tags: ["career", "ats", "evidence-gated", "local-first"],
    relationships: [
      { kind: "uses", to: "pkg.ats-resume" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "apps/ats-resume-optimizer",
  },
  {
    id: "app.shop-pages",
    kind: "application",
    name: "Shop Pages",
    summary:
      "The public server for a shop's owned_website page. Imports the same handler as the Supabase `site` function rather than copying it, so there is one implementation and one set of tests; what differs is a host that does not rewrite HTML to text/plain, and pages at /<slug> instead of /functions/v1/site/<slug>.",
    maturity: "built_undeployed",
    reuse: ["commercial", "reusable"],
    owner: "Herman Legacy Digital",
    layer: "HL-BOS",
    key: "shop-pages",
    location: "apps/shop-pages",
    tags: ["public", "http", "barberos", "deployable"],
    relationships: [
      { kind: "consumes", to: "db.barberos" },
      { kind: "consumes", to: "fn.site" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "A deployment was recorded on 2026-09-11 (commit a5dc6cd). Not checked since, so it is not claimed to be running. apps/shop-pages and supabase/functions/site are in this repository with their unit tests.",
  },
  {
    id: "app.barbershop",
    kind: "application",
    name: "BarberOS (the shop's app)",
    summary:
      "The shop's own surface: a barber signs in and runs their page themselves. BarberOS had a capability spine, a module and a public page long before it had anywhere for the shop to stand -- PostgREST exposes only `public` and every write function lives in `barberos`. Migration 0056 is the door; this is the room behind it.",
    maturity: "built_undeployed",
    reuse: ["commercial"],
    owner: "Herman Legacy Digital",
    layer: "HL-BOS",
    key: "barbershop",
    location: "apps/barbershop",
    tags: ["authenticated", "barberos", "customer-facing", "deployable"],
    relationships: [
      { kind: "consumes", to: "db.barberos" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "A deployment was recorded on 2026-09-13. Not checked since, so it is not claimed to be running. apps/barbershop is in this repository with unit tests and pgTAP coverage of the public.barberos_* functions it calls.",
  },
  {
    id: "app.barberos-cockpit",
    kind: "application",
    name: "Barbershop Transformation Cockpit",
    summary:
      "The internal operator console for the BarberOS managed service, and the first application on this platform to call a barberos_* RPC at all: pipeline board, prospect intake, audit runs with evidence labelling, the discovery call, the catalog-bounded proposal builder, the sale, onboarding a sold shop into its own tenant, capability delivery, the shop's owned page, the client book and the retention call list. It adds NO schema of its own \u2014 it is a UI over the public.barberos_* and public.barberos_audit_* RPCs, so RLS, tenancy, permissions, audit logging and the capability catalog's honesty rules remain the only authority. What it refuses to do is the point: it cannot offer a capability the catalog has not shipped, cannot show a composite score without its coverage, cannot create a client tenant without an accepted proposal, labels every unevidenced finding as inference, and reports no revenue, traffic, ranking or message-delivery figure because this platform holds none of those.",
    maturity: "built_undeployed",
    reuse: ["internal_only", "reusable"],
    owner: "Herman Legacy Digital",
    layer: "HL-BOS",
    key: "barberos-cockpit",
    location: "apps/barberos-cockpit",
    tags: ["spa", "authenticated", "internal", "operator"],
    relationships: [
      { kind: "uses", to: "api.barberos-audit" },
      { kind: "uses", to: "api.barberos-cockpit" },
      { kind: "uses", to: "db.barberos" },
      { kind: "uses", to: "db.transform_audit" },
      { kind: "uses", to: "svc.identity" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "apps/barberos-cockpit (59 unit assertions in src/lib/model.test.ts)",
  },
  {
    id: "app.hl-bti",
    kind: "application",
    name: "HL-BTI App",
    summary:
      "Authenticated, cloud-persistent BTI front end. Thin RLS-trusting client over the public bti_* RPCs — the reference shape for future product UIs.",
    maturity: "built_undeployed",
    reuse: ["commercial", "reusable"],
    owner: "HSCS Consulting",
    layer: "HL-BTI",
    key: "hl-bti",
    location: "apps/hl-bti",
    tags: ["spa", "authenticated", "deployable"],
    relationships: [
      { kind: "uses", to: "api.bti-public" },
      { kind: "uses", to: "pkg.bti-engine" },
      { kind: "uses", to: "svc.identity" },
      { kind: "provides", to: "prod.hl-bti" },
    ],
    evidence: "apps/hl-bti",
  },
  {
    id: "app.hl-bti-alpha",
    kind: "application",
    name: "HL-BTI Alpha (demo)",
    summary:
      "Offline, browser-storage demo of the same engine (EO-001 demonstration). Maps 1:1 to future bti.* RPCs; shares @hl-bos/bti-engine so the math can't drift.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "HSCS Consulting",
    layer: "HL-BTI",
    key: "hl-bti-alpha",
    location: "apps/hl-bti-alpha",
    tags: ["demo", "offline"],
    relationships: [
      { kind: "uses", to: "pkg.bti-engine" },
      { kind: "provides", to: "prod.hl-bti" },
    ],
    evidence: "apps/hl-bti-alpha",
  },
  {
    id: "app.executive-portal",
    kind: "application",
    name: "Herman Legacy Executive Portal",
    summary:
      "Secure, read-only, cloud-deployable executive view over the Enterprise Catalog and Software Factory. Reuses @hl-bos/catalog; contains no shell/git/pnpm/filesystem command surface. Authenticated via HL-BOS identity; separate from the localhost-only Control Center.",
    maturity: "built_undeployed",
    reuse: ["internal_only", "reusable"],
    owner: "Herman Legacy Platform",
    layer: "Tooling",
    key: "executive-portal",
    location: "apps/executive-portal",
    tags: ["executive", "read-only", "authenticated", "cloud"],
    relationships: [
      { kind: "consumes", to: "pkg.catalog" },
      { kind: "uses", to: "svc.identity" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "apps/executive-portal (Phase VII)",
  },
  {
    id: "app.herman-legacy-digital",
    kind: "application",
    name: "Herman Legacy Digital",
    summary:
      "The customer-facing AI-powered Business Transformation company (hermanlegacydigital.com): a public marketing + assessment-intake site and an authenticated client portal, assembled on HL-BOS. Reuses @hl-bos/catalog, @hl-bos/transformation-intelligence and HL-BOS identity; introduces no duplicate identity/CRM/workflow/portal systems. Release 1 built, not deployed.",
    maturity: "built_undeployed",
    reuse: ["commercial", "reusable"],
    owner: "Herman Legacy Digital",
    layer: "HL-BTI",
    key: "herman-legacy-digital",
    location: "apps/herman-legacy-digital",
    tags: ["customer-facing", "website", "portal", "cloud"],
    relationships: [
      { kind: "consumes", to: "pkg.catalog" },
      { kind: "uses", to: "pkg.transformation-intelligence" },
      { kind: "uses", to: "svc.identity" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "apps/herman-legacy-digital (Phase 6, Release 1); built, not deployed",
  },
  {
    id: "app.hscs-website",
    kind: "application",
    name: "HSCS Marketing Website",
    summary:
      "The public HSCS marketing site (Herman Supply Chain Solutions — Transportation & Operations Consulting), implementing the approved HSCS Commercial Launch Phase 1 Baseline. Milestone 2A: application foundation + Design System tokens in code + shared header/nav/footer + homepage only. No assessment intake, no Supabase, no analytics; not deployed.",
    maturity: "built_undeployed",
    reuse: ["commercial"],
    owner: "Herman Supply Chain Solutions",
    layer: "HL-BTI",
    key: "hscs-website",
    location: "apps/hscs-website",
    tags: ["customer-facing", "website", "marketing", "hscs"],
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "apps/hscs-website (Milestone 2A: foundation + homepage); built, not deployed",
  },
  {
    id: "app.venture-studio",
    kind: "application",
    name: "Herman Legacy Venture Studio (HLVS V2)",
    summary:
      "Internal executive opportunity-intelligence app (HLVS V2), assembled on HL-BOS. Reuses @hl-bos/catalog, @hl-bos/venture-studio and HL-BOS identity; reads the hlvs Factory for readiness preview only. V2-1 foundation built; vstudio migration unapplied pending CEO approval; not deployed.",
    maturity: "built_undeployed",
    reuse: ["commercial", "reusable"],
    owner: "Herman Legacy Venture Studio",
    layer: "HL-BTI",
    key: "venture-studio",
    location: "apps/venture-studio",
    tags: ["executive", "intelligence", "internal", "opportunity"],
    relationships: [
      { kind: "consumes", to: "pkg.catalog" },
      { kind: "uses", to: "pkg.venture-studio" },
      { kind: "uses", to: "svc.identity" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "apps/venture-studio (HLVS V2, V2-1); not deployed",
  },
  {
    id: "app.highlightai-football",
    kind: "application",
    name: "HighlightAI Football",
    summary:
      "Upload the game, pick the player, get the highlights. Player detection, tracking, play segmentation and highlight generation for youth and high-school football film. Assembled on HL-BOS identity/tenancy/permissions/audit/events; adds the `highlight` schema and the @hl-bos/highlight-football engine. Built and tested locally; runs in DEMO mode — no CV model installed, no real film processed, migration 0049 unapplied.",
    maturity: "built_undeployed",
    reuse: ["commercial"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "highlightai-football",
    location: "apps/highlightai-football",
    tags: ["sports", "video", "computer-vision", "youth", "customer-facing"],
    relationships: [
      { kind: "uses", to: "pkg.highlight-football" },
      { kind: "uses", to: "svc.identity" },
      { kind: "consumes", to: "db.highlight" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "apps/highlightai-football; builds and serves all 14 screens; 38 app tests green; DEMO mode only, not deployed",
  },
  {
    id: "pkg.highlight-football",
    kind: "package",
    name: "@hl-bos/highlight-football",
    summary:
      "The football intelligence behind HighlightAI: lighting-tolerant uniform colour matching, temporal jersey-number voting, player re-identification, motion-based play segmentation and snap detection, position-aware involvement scoring, clip windowing, smart crop and reel assembly. Pure and deterministic — no network, no GPU, no media toolchain — so every product decision is testable without a video card.",
    maturity: "live",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "highlight-football",
    location: "packages/highlight-football",
    tags: ["package", "domain-logic", "computer-vision", "sports"],
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "packages/highlight-football; 269 tests green; 7 named film-failure fixtures asserted end to end",
  },
  {
    id: "pkg.sceneflow",
    kind: "package",
    name: "@hl-bos/sceneflow",
    summary:
      "The SceneFlow AI continuation engine: cast understanding and CharacterLock, SceneLock inheritance, the semantic spatial map, the structural interaction graph, reciprocal affection, the story planner, the continuity engine and server-side prompt composition — plus the deterministic real-person safety boundary that every request passes before a provider is contacted. Pure and deterministic: no network, no model, no secrets, so both the continuity rules and the safety gate are testable without a provider key.",
    maturity: "built_undeployed",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "sceneflow",
    location: "packages/sceneflow",
    tags: ["package", "domain-logic", "image-generation", "safety", "consumer"],
    relationships: [
      { kind: "consumes", to: "db.sceneflow" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "packages/sceneflow; 204 tests green; the policy pre-gate and the intimacy ceiling each verified by mutation (disabling either fails 3 tests); no image or moderation vendor is wired, so nothing generates yet",
  },
  {
    id: "pkg.hype-video",
    kind: "package",
    name: "@hl-bos/hype-video",
    summary:
      "The 5-Star Hype Video engine: eight seed templates, the deterministic template writer, AI prompt templates, a swappable writer boundary with a Claude writer, the fabrication guard (no number, honour or recruiting claim the user did not enter), a keyword content screen, the project status and consent rules, export to text/Markdown/JSON, and adapter contracts for video, music, voice, payments and media moderation. Pure: no network or secrets needed.",
    maturity: "built_undeployed",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "hype-video",
    location: "packages/hype-video",
    tags: ["package", "domain-logic", "sports", "content-generation", "consumer"],
    relationships: [
      { kind: "consumes", to: "db.hype" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "packages/hype-video; 100 tests green; the fabrication guard verified by mutation (planting 'Undefeated. 12-0.' in the writer fails 20 tests)",
  },
  {
    id: "pkg.jersey-sort",
    kind: "package",
    name: "@hl-bos/jersey-sort",
    summary:
      "The JerseySort AI engine: the swappable ImageAnalysisProvider boundary with a Claude vision provider, the rules that tell a jersey number from a scoreboard, yard marker or sign (and cap context-blind OCR below the automatic band), configurable high/medium/low confidence bands, the review and gallery rules, jersey-number canonicalisation (0 and 00 distinct), the search parser ('24', '#24', 'October 3', names) and a streaming ZIP writer. Pure: no network or secrets needed.",
    maturity: "built_undeployed",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "jersey-sort",
    location: "packages/jersey-sort",
    tags: [
      "package",
      "domain-logic",
      "sports",
      "computer-vision",
      "provider-abstraction",
    ],
    relationships: [
      { kind: "consumes", to: "db.jerseysort" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "packages/jersey-sort; 76 tests green; the Claude provider tested with an injected client only — never run against the live API",
  },
  {
    id: "pkg.date-sort",
    kind: "package",
    name: "@hl-bos/date-sort",
    summary:
      "DateSort's engine: identifies photos by their bytes (JPG/JPEG, PNG, HEIC, Canon CR2/CR3), reads capture dates (DateTimeOriginal, then CreateDate, never the EXIF edit time) including read-only Canon CR3 and HEIC metadata readers, groups photos into shooting days, and scans folders through a single filesystem module that can only read.",
    maturity: "prototype",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "date-sort",
    location: "packages/date-sort",
    tags: ["package", "domain-logic", "photos", "exif", "read-only"],
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "packages/date-sort; date readers checked against ExifTool on real Canon EOS M50 (CR3) and EOS 350D (CR2) files; a source test fails the build if the scanner ever gains a write",
  },
  {
    id: "pkg.product-factory",
    kind: "package",
    name: "@hl-bos/product-factory",
    summary:
      "Digital Product Factory: one content source built into a paperback interior and cover, a fillable PDF and a self-contained HTML app. Publishes and sells nothing.",
    maturity: "prototype",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "product-factory",
    location: "packages/product-factory",
    tags: ["package", "domain-logic", "print", "pdf", "product"],
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "packages/product-factory; first product is PROPOSED, not approved; tests green; no printed proof or storefront upload has been made",
  },
  {
    id: "pkg.game-cut",
    kind: "package",
    name: "@hl-bos/game-cut",
    summary:
      "Two whole-game camera recordings in, one video out. Lines the two cameras up by the sound they share, follows the play from one end of the ice to the other (holding each camera a few seconds, leaving out long quiet stretches), and joins the pieces in game order; or cuts highlights around times a person types, using the camera that saw each moment best. Needs ffmpeg. Reads the videos and writes only its result, under a temporary name until it is whole; never changes an original.",
    maturity: "prototype",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "game-cut",
    location: "packages/game-cut",
    tags: ["package", "domain-logic", "video", "sports", "local-first"],
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "packages/game-cut; tested end to end with ffmpeg on made-up two-camera recordings with known sounds and movements (one started 7.3 s late): it recovers the offset, picks the right camera per moment, follows the play, cancels without leaving a half-written file, and never changes an original. NOT yet run on a real game: loudness and movement only stand in for where the puck is",
  },
  {
    id: "app.ace-hub",
    kind: "application",
    name: "ACE hub",
    summary:
      "The always-on part of the AI Collaboration Engine: AI clients from each provider connect with their own key to receive and return work, a worker runs on a timer under the spend limits, and a CEO page approves, stops and reports. Tested locally. Not deployed, and no live AI client has connected.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "ace-hub",
    location: "apps/ace-hub",
    tags: ["ace", "ai-agents", "mcp", "approval"],
    relationships: [
      { kind: "uses", to: "pkg.ace" },
      { kind: "uses", to: "pkg.agency-os" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "apps/ace-hub",
  },
  {
    id: "pkg.ace",
    kind: "package",
    name: "@hl-bos/ace",
    summary:
      "The HLG AI Collaboration Engine: one shared record of messages, tasks, CEO approvals, independent review, spend limits, emergency stop and audit history for AI roles from OpenAI and Anthropic. Reuses the Agency OS AI provider and budget reservation logic. Includes an unattended worker and ten AI employee definitions; no live AI-to-AI exchange has happened. It cannot deploy, pay or send anything.",
    maturity: "built_undeployed",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "ace",
    location: "packages/ace",
    tags: ["package", "domain-logic", "ai-agents", "approval", "audit"],
    relationships: [
      { kind: "uses", to: "pkg.agency-os" },
      { kind: "consumes", to: "pkg.catalog" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "packages/ace; unit tests green. Provider clients tested against stand-ins only; never called a live AI service",
  },
  {
    id: "pkg.agency-os",
    kind: "package",
    name: "@hl-bos/agency-os",
    summary:
      "The HLG Agency OS working engine for the HSCS consulting track: reads a prospect CSV or the public FMCSA census into one company record per business (facts always imported as inferred, a person verifies each with a source link), scores HSCS fit with a rule-based, evidence-backed rubric that never counts unknown as zero, composes a general first message that cannot state an unverified claim, and runs the human-approved, hand-sent workflow (named approver, suppression and unsubscribe, 30-day repeat block, required opt-out and postal address, append-only event log). Storage is behind a repository interface. It cannot send a message.",
    maturity: "built_undeployed",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "agency-os",
    location: "packages/agency-os",
    tags: ["package", "domain-logic", "agency-os", "hscs", "outreach-approval"],
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "packages/agency-os; unit tests green. The FMCSA loader was run once against the live public dataset (100 real New York carriers into memory only, nothing stored or contacted). Not connected to the Agency OS database, which is unapplied to production",
  },
  {
    id: "pkg.presence-scanner",
    kind: "package",
    name: "@hl-bos/presence-scanner",
    summary:
      "The HLG Presence Scanner engine: finds local businesses (Google Places Text Search behind an adapter, or a pasted list / CSV), inspects each website through the existing SSRF-safe discovery scanner (runScan, extractFindings, rubric-0.1.0, reused unchanged), adds conversion detectors (booking, ordering, menu, pricing, directions, registration, and for professional services consultation, industries, process, proof, plus verification-only observations), de-duplicates, qualifies and scores with the deterministic, versioned presence-opportunity-0.2.0 rubric driven by a vertical registry, where every point names a rule and its evidence and unchecked data is never scored as zero. Suggested services come from the BTI growth map. Storage is behind a repository interface; Google content other than the place ID expires after 30 days.",
    maturity: "built_undeployed",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "presence-scanner",
    location: "packages/presence-scanner",
    tags: ["package", "domain-logic", "lead-discovery", "website-scanner", "scoring"],
    relationships: [
      { kind: "uses", to: "pkg.bti-engine" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "packages/presence-scanner; tests green; the Google Places client tested with an injected fetch only — never run against the live API (no key configured)",
  },
  {
    id: "pkg.site-builder",
    kind: "package",
    name: "@hl-bos/site-builder",
    summary:
      "The HLG Instant Site Builder engine: turns a Presence Scanner lead into a one-page demo website for contractors, salons/barbers, restaurants/bars and professional-services firms (one site vertical registry entry per vertical; batches of up to 10), or a verified Business Profile into a private internal draft, in the shared HLG static-site design. Facts come only from the lead; everything else is marked Sample. Copy comes from a Claude writer (structured output, refusal fallback) or the deterministic template writer, and every word passes a fabrication guard (no prices, guarantees, credentials, history, ratings or invented numbers). The real Google rating is shown only with attribution. Renders one noindex HTML file with no scripts, plus a launch checklist from the lead's findings and a ZIP export. Publishes nothing.",
    maturity: "built_undeployed",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "site-builder",
    location: "packages/site-builder",
    tags: [
      "package",
      "domain-logic",
      "site-generation",
      "copywriting",
      "provider-abstraction",
    ],
    relationships: [
      { kind: "uses", to: "pkg.presence-scanner" },
      { kind: "uses", to: "pkg.jersey-sort" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "packages/site-builder; tests green; the Claude writer tested with an injected client only — never run against the live API (no key configured)",
  },
  {
    id: "mod.sceneflow-local",
    kind: "module",
    name: "sceneflow-local (image worker)",
    summary:
      "The local image worker for SceneFlow: loads an openly licensed image model on the operator's own machine and returns a picture. No photograph leaves the machine and nothing is metered. Imports with no model stack installed, so its job contract, model choice and every failure path are testable on a laptop with no GPU. There is NO silent fallback — a missing model raises ModelUnavailableError rather than producing a placeholder. 27 tests, including a cross-language contract asserting it loads the same model the console says it will. The generation path itself is UNVERIFIED: no checkpoint has been loaded.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "sceneflow-local",
    location: "services/sceneflow-local",
    tags: ["module", "python", "image-generation", "local", "consumer"],
    relationships: [
      { kind: "uses", to: "pkg.sceneflow" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "services/sceneflow-local; 27 pytest tests green; cross-language contract mutation-checked against packages/sceneflow/src/routes.ts; no model checkpoint has ever been loaded",
  },
  {
    id: "pkg.venture-studio",
    kind: "package",
    name: "@hl-bos/venture-studio",
    summary:
      "Pure, tested domain logic for HLVS V2: opportunity statuses, evaluation dimensions, deterministic reuse scoring over @hl-bos/catalog, advisory-recommendation vs authoritative-decision separation, and read-only Factory readiness. No I/O.",
    maturity: "live",
    reuse: ["reusable"],
    owner: "Herman Legacy Venture Studio",
    layer: "HL-BTI",
    key: "venture-studio",
    location: "packages/venture-studio",
    tags: ["package", "domain-logic", "reuse-scoring"],
    relationships: [
      { kind: "consumes", to: "pkg.catalog" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "packages/venture-studio (HLVS V2, V2-1); tested",
  },

  // ======================================================================
  // SHARED PACKAGES
  // ======================================================================
  {
    id: "pkg.ats-resume",
    kind: "package",
    name: "@hl-bos/ats-resume",
    summary:
      "The ATS Resume Optimizer engine: resume and job-posting parsing, the evidence matrix, terminology mapping, keyword analysis, internal scoring, the claim validator, and dependency-free DOCX/PDF generation. Pure and I/O-free — no database, no filesystem, no environment.",
    maturity: "live",
    reuse: ["reusable", "commercial"],
    owner: "Herman Legacy Software Ventures",
    layer: "HL-BOS",
    key: "ats-resume",
    location: "packages/ats-resume",
    tags: ["package", "domain-logic", "evidence-gated", "document-generation"],
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence: "packages/ats-resume",
  },
  {
    id: "pkg.config",
    kind: "package",
    name: "@hl-bos/config",
    summary:
      "The only sanctioned reader of process.env — Zod-validated, classified, ESLint-enforced. A leaked secret fails the boot rather than reaching a browser.",
    maturity: "live",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "config",
    location: "packages/config",
    tags: ["config", "secrets", "utility"],
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence: "packages/config",
  },
  {
    id: "pkg.bti-engine",
    kind: "package",
    name: "@hl-bos/bti-engine",
    summary:
      "Canonical deterministic scoring/lifecycle/growth/blueprint engine for HL-BTI, mirrored by the DB authority and edge layer — one algorithm, same numbers everywhere.",
    maturity: "live",
    reuse: ["reusable", "commercial"],
    owner: "HSCS Consulting",
    layer: "HL-BTI",
    key: "bti-engine",
    location: "packages/bti-engine",
    tags: ["engine", "scoring", "deterministic"],
    relationships: [
      { kind: "provides", to: "ai.deterministic-scoring" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "packages/bti-engine",
  },
  {
    id: "pkg.transformation-intelligence",
    kind: "package",
    name: "@hl-bos/transformation-intelligence",
    summary:
      "HL-BTI v2 — the reusable Business Transformation Intelligence engine. A composition layer over @hl-bos/bti-engine (scoring/consulting) and @hl-bos/catalog (Software Factory): configurable scoring, evidence-gated impact/ROI, factory reuse %, CEO-approval gating, HLVS software-opportunity and government-contracts intelligence. No hardcoded industries; nothing fabricated.",
    maturity: "built_undeployed",
    reuse: ["reusable", "commercial"],
    owner: "HSCS Consulting",
    layer: "HL-BTI",
    key: "transformation-intelligence",
    location: "packages/transformation-intelligence",
    tags: ["engine", "intelligence", "recommendations", "deterministic", "reuse"],
    relationships: [
      { kind: "uses", to: "pkg.bti-engine" },
      { kind: "uses", to: "pkg.catalog" },
      { kind: "provides", to: "ai.recommendation-engine" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "packages/transformation-intelligence (Phase VIII)",
  },
  {
    id: "pkg.bte-pipeline",
    kind: "package",
    name: "@hl-bos/bte-pipeline",
    summary:
      "The Business Transformation Engine automated intake pipeline core: deterministic, DB-agnostic orchestration (12-state processing machine, evidence-status + finding-confidence model, 11-section draft report reusing @hl-bos/bti-engine, never-overwrite-approved versioning). Persistence, notification and delivery bind through injected adapters; no I/O and nothing sent on its own.",
    maturity: "built_undeployed",
    reuse: ["reusable", "commercial"],
    owner: "Herman Legacy Digital",
    layer: "HL-BTI",
    key: "bte-pipeline",
    location: "packages/bte-pipeline",
    tags: ["package", "pipeline", "domain-logic", "deterministic"],
    relationships: [
      { kind: "uses", to: "pkg.bti-engine" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence: "packages/bte-pipeline; 35 tests; docs/products/hld-bte-intake",
  },
  {
    id: "pkg.bti-cycle",
    kind: "package",
    name: "@hl-bos/bti-cycle",
    summary:
      "BTI V1 — one transformation cycle, Customer Goal → Measurement Contract, implementing the approved BTI constitution (Reasoning Ledger, Confidence State Machine, Evidence Appetite, Recommendation Stability, Measurement Contract). Deterministic and DB-agnostic: it caps its own confidence, refuses to score what it cannot size, prioritises the evidence most likely to prove it wrong, and emits one of four permitted outputs. Reasoning spine only — no persistence, execution or UI.",
    maturity: "built_undeployed",
    reuse: ["reusable", "commercial"],
    owner: "Herman Legacy Digital",
    layer: "HL-BTI",
    key: "bti-cycle",
    location: "packages/bti-cycle",
    tags: ["package", "reasoning", "methodology", "deterministic", "truth-mode"],
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "packages/bti-cycle; 23 tests incl. the real Saffer proof (src/saffer.test.ts)",
  },
  {
    id: "pkg.bti-venuewise",
    kind: "package",
    name: "@hl-bos/bti-venuewise",
    summary:
      "Venuewise startup-analysis pipeline — runs Venuewise through the BTI reasoning contract adapted to a startup value chain (Problem → … → Margin). Reuses @hl-bos/bti-cycle's confidence machine, evidence model and four permitted outputs; adds source-labeled Venuewise evidence, a Reasoning Ledger, a Measurement Contract, and a decision-ready Business Transformation Report. Deterministic; invents no data; separates a functioning product from a functioning business.",
    maturity: "built_undeployed",
    reuse: ["reusable", "commercial"],
    owner: "Herman Legacy Digital",
    layer: "HL-BTI",
    key: "bti-venuewise",
    location: "packages/bti-venuewise",
    tags: ["package", "reasoning", "startup", "deterministic", "truth-mode"],
    relationships: [
      { kind: "uses", to: "pkg.bti-cycle" },
      { kind: "owned_by", to: "repo.hl-bos-platform" },
    ],
    evidence:
      "packages/bti-venuewise; 15 tests; report from docs/products/venuewise-*harvest",
  },
  {
    id: "pkg.catalog",
    kind: "package",
    name: "@hl-bos/catalog",
    summary:
      "The Enterprise Catalog engine (this package): curated registry + repository scanner + metrics/search/graph. The single source of truth surfaced by the Control Center.",
    maturity: "live",
    reuse: ["reusable", "internal_only"],
    owner: "Herman Legacy Platform",
    layer: "Tooling",
    key: "catalog",
    location: "packages/catalog",
    tags: ["catalog", "governance", "atlas"],
    relationships: [
      { kind: "owned_by", to: "repo.hl-bos-platform" },
      { kind: "provides", to: "wf.catalog-governance" },
    ],
    evidence: "packages/catalog",
  },
  {
    id: "pkg.video-studio",
    kind: "package",
    name: "@hl-bos/video-studio",
    summary:
      "Still image to video. Detects the panels inside a composite image, plans a shot list with pans and zooms, and resolves that plan to an exact frame at any millisecond. Pure and deterministic — no network, no API key, no media toolchain. It does not generate motion: every pixel comes from the source image.",
    maturity: "live",
    reuse: ["reusable", "internal_only"],
    owner: "Herman Legacy Platform",
    layer: "Tooling",
    key: "video-studio",
    location: "packages/video-studio",
    tags: ["media", "video", "deterministic"],
    metrics: { tests: 51 },
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence: "packages/video-studio; apps/control-center/src/app/video",
  },

  // ======================================================================
  // SHARED SERVICES
  // ======================================================================
  ...sharedService(
    "identity",
    "Identity & Auth",
    "identity",
    8,
    "live",
    ["reusable"],
    "Profiles, memberships, invitations on Supabase Auth. profiles.id = auth.users.id.",
    ["db.identity", "mod.identity-core"],
  ),
  ...sharedService(
    "tenancy",
    "Multi-Tenancy",
    "platform",
    1,
    "live",
    ["reusable"],
    "One tenant concept (first-party + customer), atomic provisioning, parent/child.",
    ["db.platform"],
  ),
  ...sharedService(
    "permissions",
    "Roles & Permissions",
    "identity",
    8,
    "live",
    ["reusable"],
    "8 roles, 17 permissions, permission-based access (never role names), no-escalation.",
    ["db.identity"],
  ),
  ...sharedService(
    "audit",
    "Audit & Security Events",
    "audit",
    2,
    "live",
    ["reusable"],
    "Append-only, immutable-even-to-admins log; triggers across all sensitive tables.",
    ["db.audit"],
  ),
  ...sharedService(
    "events",
    "Event Bus (outbox)",
    "events",
    4,
    "live",
    ["reusable"],
    "Transactional outbox, at-least-once delivery, handler registry. Exactly one bus.",
    ["db.events", "mod.events-bus"],
  ),
  ...sharedService(
    "entitlements",
    "Entitlements",
    "entitlements",
    4,
    "live",
    ["reusable"],
    "Feature catalog, plan mapping, module activation, has_feature().",
    ["db.entitlements"],
  ),
  ...sharedService(
    "integrations",
    "Integrations Registry",
    "integrations",
    5,
    "live",
    ["reusable", "requires_documentation"],
    "Connector/connection/sync/webhook framework; live connector code still to come.",
    ["db.integrations"],
  ),
  ...sharedService(
    "ai-gateway",
    "AI Gateway",
    "ai",
    7,
    "live",
    ["reusable"],
    "Single metered door to every model: registry, run ledger, budgets, guardrail hook.",
    ["db.ai", "ai.gateway-runtime", "mod.ai-gateway"],
  ),
  ...sharedService(
    "workflows",
    "Workflows / Human Gate",
    "workflows",
    3,
    "live",
    ["reusable"],
    "Reusable human-approval instances/tasks/approvals. The gate before anything risky.",
    ["db.workflows", "wf.human-approval-gate"],
  ),
  ...sharedService(
    "billing",
    "Billing",
    "billing",
    8,
    "live",
    ["reusable", "requires_refactor"],
    "Subscriptions, invoices, payments, entitlement reconciliation. Stripe adapter is stubbed.",
    ["db.billing", "mod.billing-core"],
  ),
  ...sharedService(
    "storage",
    "Storage",
    "storage_meta",
    1,
    "live",
    ["reusable"],
    "File registry, retention classes, signed-URL access boundary, path-safety.",
    ["db.storage_meta", "mod.storage"],
  ),
  ...sharedService(
    "comms",
    "Communications",
    "comms",
    7,
    "live",
    ["reusable"],
    "Email/SMS templates, consent, suppression, send-with-approval.",
    ["db.comms", "mod.comms"],
  ),
  ...sharedService(
    "social",
    "Social Publishing",
    "social",
    6,
    "built_undeployed",
    ["reusable"],
    "Publishes approved content to Herman Legacy-owned channels: Facebook Page, Instagram, LinkedIn member, TikTok inbox. Approval-gated, per-target fan-out, append-only attempt log.",
    ["db.social", "mod.social-publishing"],
  ),
  ...sharedService(
    "discovery",
    "Discovery & Assessment",
    "discovery",
    19,
    "live",
    ["reusable", "commercial"],
    "The BI engine: collectors → unified profile → scored assessment → blueprint.",
    ["db.discovery", "mod.discovery-engine", "mod.blueprint-engine"],
  ),
  ...sharedService(
    "commerce-provisioning",
    "Commerce & Provisioning",
    "sales",
    14,
    "live",
    ["reusable"],
    "Proposal → agreement → provisioning request → work order → factory authorization.",
    ["db.sales", "db.provisioning", "mod.commerce-provisioning"],
  ),

  // ======================================================================
  // AI CAPABILITIES
  // ======================================================================
  {
    id: "ai.gateway-runtime",
    kind: "ai_capability",
    name: "AI Gateway Runtime",
    summary:
      "Authenticated model execution: begin run → provider (Anthropic/mock) → cost from pricing → finish run. Real tokens only; keyless and inactive today.",
    maturity: "built_undeployed",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    tags: ["ai", "gateway", "metered"],
    relationships: [{ kind: "uses", to: "svc.ai-gateway" }],
    evidence: "supabase/functions/ai-gateway",
  },
  {
    id: "ai.injection-fence",
    kind: "ai_capability",
    name: "Prompt-Injection Fence",
    summary:
      "Fences untrusted scanned content before it reaches a model, so a hostile web page cannot hijack the prompt.",
    maturity: "built_undeployed",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    tags: ["ai", "safety"],
    relationships: [{ kind: "uses", to: "svc.ai-gateway" }],
    evidence: "supabase/functions/_shared/discovery/injection",
  },
  {
    id: "ai.deterministic-scoring",
    kind: "ai_capability",
    name: "Deterministic Scoring Engines",
    summary:
      "Digital Maturity (12 dims), Business Health (8 dims), BTI executive (7 scores), Growth Intelligence. Weighted rules over evidence; null-not-zero. The real intelligence.",
    maturity: "live",
    reuse: ["reusable", "commercial"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    tags: ["scoring", "deterministic", "bi"],
    relationships: [
      { kind: "uses", to: "svc.discovery" },
      { kind: "extends", to: "mod.discovery-engine" },
    ],
    evidence: "packages/bti-engine; migrations 0020/0023/0026",
  },
  {
    id: "ai.conformance-engine",
    kind: "ai_capability",
    name: "Blueprint Conformance Engine",
    summary:
      "Deterministic pass/fail on delivered work; flags unauthorized module duplication; has a non-waivable failure list. No AI substitution.",
    maturity: "live",
    reuse: ["reusable"],
    owner: "HLVS",
    layer: "HLVS",
    tags: ["factory", "governance", "deterministic"],
    relationships: [{ kind: "uses", to: "db.hlvs" }],
    evidence: "migration 0025; _shared/hlvs/conformance",
  },
  {
    id: "ai.readiness-engine",
    kind: "ai_capability",
    name: "Factory Readiness Engine",
    summary:
      "Deterministic readiness verdict (ready / blocked / needs_review) for a build package. No AI input; mirrored in DB and edge.",
    maturity: "live",
    reuse: ["reusable"],
    owner: "HLVS",
    layer: "HLVS",
    tags: ["factory", "readiness"],
    relationships: [{ kind: "uses", to: "db.hlvs" }],
    evidence: "migration 0025; _shared/hlvs/readiness",
  },
  {
    id: "ai.recommendation-engine",
    kind: "ai_capability",
    name: "Recommendation Engine",
    summary:
      "Rules-as-data; each recommendation cites its rule + evidence; 5 categorical priority bands (no false precision).",
    maturity: "live",
    reuse: ["reusable", "commercial"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    tags: ["recommendations", "rules"],
    relationships: [
      { kind: "uses", to: "svc.discovery" },
      { kind: "extends", to: "mod.blueprint-engine" },
    ],
    evidence: "migration 0023; _shared/blueprint/rules",
  },
  {
    id: "ai.duplicate-check",
    kind: "ai_capability",
    name: "Duplicate-Risk Check",
    summary:
      "Deterministic reuse/extend/adapter/new determination guarding against duplication. AI advice is stored, never authoritative; a human approves.",
    maturity: "live",
    reuse: ["reusable"],
    owner: "HLVS",
    layer: "HLVS",
    tags: ["factory", "anti-duplication"],
    relationships: [{ kind: "uses", to: "db.hlvs" }],
    evidence: "migration 0025 hlvs.duplicate_check",
  },

  // ======================================================================
  // MODULES (engineering registry — the hlvs.modules concept)
  // ======================================================================
  ...moduleAsset(
    "discovery-engine",
    "Discovery Engine",
    "discovery",
    "Many evidence collectors → one Unified Business Profile → scored assessment.",
    ["svc.discovery"],
  ),
  ...moduleAsset(
    "blueprint-engine",
    "Blueprint Engine",
    "discovery",
    "Assessment → versioned, evidence-traced transformation plan (findings, roadmap, impact).",
    ["svc.discovery"],
  ),
  ...moduleAsset(
    "website-scanner",
    "Website Scanner",
    "discovery",
    "SSRF-safe deterministic evidence collection; rubric scoring; optional AI narrative.",
    ["svc.discovery", "ai.injection-fence"],
  ),
  ...moduleAsset(
    "commerce-provisioning",
    "Commerce & Provisioning",
    "sales",
    "Proposal → agreement → provisioning request → work order → factory authorization.",
    ["svc.commerce-provisioning"],
  ),
  ...moduleAsset(
    "hlvs-factory",
    "HLVS Software Factory",
    "hlvs",
    "The governed loop: blueprint → creation order → prompt package → dev run → conformance → build package.",
    ["ai.conformance-engine", "ai.readiness-engine"],
    "HLVS",
  ),
  ...moduleAsset(
    "bti-platform",
    "BTI Platform",
    "bti",
    "Executive scoring, engagement lifecycle, Executive Blueprint, ROI, CEO dashboard.",
    ["pkg.bti-engine"],
    "HL-BTI",
  ),
  ...moduleAsset(
    "visibility-assessments",
    "Visibility Assessments",
    "visibility",
    "Prospect capture, 16-category assessment, Business Growth Score, recommendations.",
    ["svc.discovery"],
  ),
  ...moduleAsset(
    "billing-core",
    "Billing Core",
    "billing",
    "Subscription/invoice/payment lifecycle + entitlement reconciliation.",
    ["svc.billing"],
  ),
  ...moduleAsset(
    "ai-gateway",
    "AI Gateway Module",
    "ai",
    "The metered AI door as an engineering module.",
    ["svc.ai-gateway"],
  ),
  ...moduleAsset(
    "comms",
    "Communications Module",
    "comms",
    "Templates, consent, suppression, send-with-approval.",
    ["svc.comms"],
  ),
  ...moduleAsset(
    "social-publishing",
    "Social Publishing Module",
    "social",
    "Compose, approve, schedule and fan out to owned social channels. Phase 1: FB Page, Instagram, LinkedIn member, TikTok inbox (draft only).",
    ["svc.social"],
  ),
  ...moduleAsset(
    "storage",
    "Storage Module",
    "storage_meta",
    "File registry, retention, signed-URL boundary.",
    ["svc.storage"],
  ),
  ...moduleAsset(
    "events-bus",
    "Event Bus Module",
    "events",
    "Transactional outbox + dispatcher.",
    ["svc.events"],
  ),
  ...moduleAsset(
    "identity-core",
    "Identity Core",
    "identity",
    "Tenancy, identity, roles, permissions — generalized from the legacy multi-org model.",
    ["svc.identity", "svc.permissions"],
  ),

  // ======================================================================
  // BUSINESS CAPABILITIES (hlvs.capabilities — 10 seeded)
  // ======================================================================
  ...capability(
    "ai-receptionist",
    "AI Receptionist",
    "Answer, qualify and route inbound contact via AI.",
  ),
  ...capability(
    "reputation-recovery",
    "Reputation Recovery",
    "Recover and manage reputation and reviews ethically.",
  ),
  ...capability("scheduling", "Scheduling", "Appointment and resource scheduling."),
  ...capability(
    "event-management",
    "Event Management",
    "Manage events, registration and logistics.",
  ),
  ...capability("registration", "Registration", "Customer/member registration flows."),
  ...capability(
    "route-assessment",
    "Route Assessment",
    "Assess and score delivery/logistics routes.",
  ),
  ...capability(
    "kpi-scoring",
    "KPI Scoring",
    "Deterministic scoring of business KPIs.",
  ),
  ...capability(
    "communications",
    "Communications",
    "Multi-channel customer communication.",
    ["svc.comms"],
  ),
  ...capability(
    "tenant-identity",
    "Tenant Identity",
    "Multi-tenant identity and access.",
    ["svc.identity"],
  ),
  ...capability(
    "document-extraction",
    "Document Extraction",
    "Extract structured data from documents.",
  ),

  // ======================================================================
  // INDUSTRY SOLUTIONS (hlvs.industry_templates — 7 seeded)
  // ======================================================================
  ...industry("salon", "Salon", "Composition for salon businesses."),
  ...industry("barbershop", "Barbershop", "Composition for barbershops."),
  ...industry(
    "transportation",
    "Transportation",
    "Composition for transportation/logistics.",
  ),
  ...industry(
    "sports-organization",
    "Sports Organization",
    "Composition for sports organizations.",
  ),
  ...industry(
    "home-services",
    "Home Services",
    "Composition for home-services businesses.",
  ),
  ...industry(
    "consulting",
    "Consulting",
    "Composition for consulting engagements (HL-BTI).",
  ),
  ...industry(
    "school-district",
    "School District",
    "Composition for school districts.",
  ),

  // ======================================================================
  // APIs
  // ======================================================================
  {
    id: "api.barberos-audit",
    kind: "api",
    name: "BarberOS Audit API",
    summary:
      "The public.barberos_audit_* RPCs over the pre-sale diagnostic. Each is SECURITY INVOKER and delegates to a transform_audit function that checks its own permission; none is granted to anon. The production migration ledger read 2026-11-04 shows the audit API (hlbos_0055 and its two repairs) applied. Two further functions, barberos_audit_my_agencies and barberos_audit_pipeline, are in migration 0073 and are NOT applied anywhere.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    tags: ["rpc", "internal", "unapplied"],
    metrics: { functions: 24 },
    relationships: [
      { kind: "uses", to: "db.transform_audit" },
      { kind: "uses", to: "db.barberos" },
      { kind: "referenced_by", to: "app.barberos-cockpit" },
    ],
    evidence:
      "migrations 0055 and 0073; supabase/tests/55_barberos_audit_api.sql, 56_barberos_cockpit_api.sql",
  },
  {
    id: "api.barberos-cockpit",
    kind: "api",
    name: "BarberOS Cockpit API",
    summary:
      "The nine public RPCs migration 0073 adds, all SECURITY INVOKER and none granted to anon. They exist because 0049\u20130055 left the transformation workflow reachable at both ends and broken in the middle: the capability catalog was readable under RLS but unreachable (so a proposal builder could not see which capability names the honesty trigger would accept), barberos.upsert_shop had been granted to authenticated since the shop record was created and never wrapped (so the shop row an accepted proposal needs could not be created, and enable_capability refuses a tenant with no shop), and platform.provision_tenant was the same (so a sold shop had nowhere to live). barberos_provision_client is the one new business primitive: it refuses a prospect with no accepted proposal, and refuses one already onboarded. barberos_catalog reports deliverable_today per bundle, which is false for all three seeded bundles because apply_bundle is all-or-nothing. UNAPPLIED anywhere, pending CEO approval.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    tags: ["rpc", "internal", "unapplied"],
    metrics: { functions: 9 },
    relationships: [
      { kind: "uses", to: "db.barberos" },
      { kind: "uses", to: "db.transform_audit" },
      { kind: "uses", to: "svc.identity" },
      { kind: "referenced_by", to: "app.barberos-cockpit" },
    ],
    evidence:
      "migration 0073; supabase/tests/56_barberos_cockpit_api.sql (75 assertions)",
  },
  {
    id: "api.bti-public",
    kind: "api",
    name: "BTI Public API",
    summary:
      "The five public.bti_* SECURITY DEFINER RPCs — the one browser-reachable surface, membership-enforced internally.",
    maturity: "live",
    reuse: ["commercial"],
    owner: "HL-BTI",
    layer: "HL-BTI",
    tags: ["rpc", "public"],
    metrics: { functions: 5 },
    relationships: [{ kind: "uses", to: "db.bti" }],
    evidence: "migration 0027",
  },
  ...api(
    "hlvs-catalog",
    "HLVS Catalog API",
    "hlvs",
    "Governed RPCs over the factory catalog (register/approve capability/module/product).",
    "HLVS",
  ),
  ...api(
    "discovery",
    "Discovery API",
    "discovery",
    "RPCs over the discovery/blueprint engine (scan, assess, recommend, generate blueprint).",
  ),
  ...api(
    "commerce",
    "Commerce API",
    "sales",
    "RPCs over the sales→provisioning pipeline (propose, agree, provision, authorize).",
  ),
  ...api(
    "ai-gateway",
    "AI Gateway API",
    "ai",
    "The authenticated model door (begin/finish run, budget checks).",
  ),
  ...api(
    "events",
    "Events API",
    "events",
    "Emit/dispatch/claim/complete for the transactional outbox.",
  ),

  // ======================================================================
  // EDGE FUNCTIONS
  // ======================================================================
  ...edgeFn(
    "ai-gateway",
    "AI Gateway",
    "The one authenticated door to every model.",
    ["ai.gateway-runtime", "db.ai"],
    ["svc.events"],
    "built_undeployed",
    ["Anthropic", "Vault"],
  ),
  ...edgeFn(
    "billing-webhook",
    "Billing Webhook",
    "The only path a payment is recorded. Stripe adapter stubbed (501).",
    ["db.billing"],
    [],
    "built_undeployed",
    ["Stripe"],
  ),
  ...edgeFn(
    "commerce-worker",
    "Commerce Worker",
    "Drafts proposals and runs provisioning readiness. Activates nothing autonomously.",
    ["svc.commerce-provisioning"],
    ["svc.events", "svc.ai-gateway"],
    "built_undeployed",
    [],
  ),
  ...edgeFn(
    "discovery-blueprint-worker",
    "Discovery Blueprint Worker",
    "Assembles a transformation blueprint deterministically; optional AI narrative.",
    ["mod.blueprint-engine"],
    ["svc.events"],
    "built_undeployed",
    [],
  ),
  ...edgeFn(
    "discovery-website-worker",
    "Discovery Website Worker",
    "Runs the SSRF-safe website scan → evidence → dimension scores.",
    ["mod.website-scanner"],
    ["svc.events"],
    "built_undeployed",
    ["Anthropic"],
  ),
  ...edgeFn(
    "events-dispatcher",
    "Events Dispatcher",
    "Drains the outbox into per-subscription deliveries. The backbone.",
    ["svc.events"],
    [],
    "built_undeployed",
    [],
  ),
  ...edgeFn(
    "hlvs-factory-worker",
    "HLVS Factory Worker",
    "Exercises the factory lifecycle without contacting Claude. Always external_execution:false.",
    ["mod.hlvs-factory"],
    ["svc.events"],
    "built_undeployed",
    [],
  ),
  ...edgeFn(
    "social-token-refresh",
    "Social Token Refresh",
    "Daily cron. Refreshes any social credential expiring within 14 days and alerts loudly on failure — the silent expired token is the most common production failure in these integrations.",
    ["svc.social"],
    [],
    "built_undeployed",
    ["Meta", "LinkedIn", "TikTok"],
  ),
  ...edgeFn(
    "team-gallery",
    "Team Gallery",
    "Serves team galleries online: the public listing for 5starsportsmedia.com (games and the chosen cover photo only), the team-password check (scrypt, guessing throttle) that issues an access pass bound to the gallery and its current password, and photos as expiring signed URLs; plus JerseySort's publish calls behind a publisher key from Vault.",
    [],
    ["db.gallery"],
    "built_undeployed",
    [],
  ),
  ...edgeFn(
    "media-review",
    "Photo Review",
    "The private photo review for 5starsportsmedia.com. DateSort connects once with its key's fingerprint and sends web-size photos through upload addresses that can only be that send's own paths; the owner (a verified, confirmed sign-in whose email is on a secret list, never in the repository) approves, rejects, renames or splits folders, files them under teams, creates teams, and flips the website's pages on or off. Approved photos on a public team's page are copied to a public bucket and taken down again when they stop qualifying. Public read routes: which pages are on, the teams, each team's page, and an anonymous count-only 'I'd like this'.",
    [],
    ["db.review", "db.site"],
    "built_undeployed",
    [],
  ),
  ...edgeFn(
    "social-publish-worker",
    "Social Publish Worker",
    "Minute cron. Claims due targets with FOR UPDATE SKIP LOCKED, runs one adapter per platform, logs every attempt. Per-target outcomes are independent.",
    ["svc.social"],
    ["svc.social"],
    "built_undeployed",
    ["Meta", "LinkedIn", "TikTok"],
  ),
  {
    id: "fn.site",
    kind: "edge_function",
    name: "Shop Page Server",
    summary:
      "Serves a shop's published owned_website page to the public internet: one slug in, one HTML page out, plus robots.txt and a sitemap. The only unauthenticated HTTP surface in the platform (verify_jwt = false) and the only one with no third-party dependency in its serving path.",
    maturity: "live",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "site",
    location: "supabase/functions/site",
    tags: ["edge", "public", "http", "barberos"],
    relationships: [
      { kind: "owned_by", to: "repo.hl-bos-platform" },
      { kind: "consumes", to: "db.barberos" },
    ],
    evidence:
      "The `site` function was found deployed when production was read on 2026-11-04, in a version older than this source. Not checked since. Needs a custom domain to serve HTML.",
  },
  {
    id: "fn._shared",
    kind: "edge_function",
    name: "Shared Edge Libraries",
    summary:
      "Provider abstractions (ai/billing/comms/discovery/blueprint/bti/hlvs/provisioning/sales/social/storage) + the outbox dispatcher pattern + vault-by-reference.",
    maturity: "built_undeployed",
    reuse: ["reusable"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "_shared",
    location: "supabase/functions/_shared",
    tags: ["infrastructure", "providers"],
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence: "supabase/functions/_shared",
  },

  // ======================================================================
  // DATABASES (schemas)
  // ======================================================================
  ...db("platform", "Platform (tenants)", 1, "HL-BOS", "Tenants and lifecycle."),
  ...db(
    "identity",
    "Identity",
    8,
    "HL-BOS",
    "Profiles, memberships, roles, permissions, invitations.",
  ),
  ...db("audit", "Audit", 2, "HL-BOS", "Append-only audit + security events."),
  ...db("events", "Events", 4, "HL-BOS", "Transactional outbox event bus + handlers."),
  ...db(
    "entitlements",
    "Entitlements",
    4,
    "HL-BOS",
    "Feature catalog, plan mapping, module activation.",
  ),
  ...db(
    "integrations",
    "Integrations",
    5,
    "HL-BOS",
    "Connector/connection/sync/webhook framework.",
  ),
  ...db(
    "ai",
    "AI",
    7,
    "HL-BOS",
    "Provider/model/prompt registry, run ledger, budgets, guardrails.",
  ),
  ...db("workflows", "Workflows", 3, "HL-BOS", "Human-approval gate."),
  ...db(
    "visibility",
    "Visibility",
    8,
    "HL-BOS",
    "VisibilityAI: sites, content, reviews, prospects, assessments.",
  ),
  ...db(
    "billing",
    "Billing",
    8,
    "HL-BOS",
    "Subscriptions, invoices, payments, plans/prices.",
  ),
  ...db(
    "storage_meta",
    "Storage Meta",
    1,
    "HL-BOS",
    "File registry, retention, access boundary.",
  ),
  ...db(
    "comms",
    "Communications",
    7,
    "HL-BOS",
    "Templates, consent, suppression, messages.",
  ),
  ...db(
    "social",
    "Social Publishing",
    6,
    "HL-BOS",
    "Owned channels, Vault-referenced credentials, posts, per-channel fan-out, append-only publish attempts, media.",
  ),
  ...db(
    "discovery",
    "Discovery",
    19,
    "HL-BOS",
    "Discovery engine + website scan + blueprint engine.",
  ),
  ...db("sales", "Sales", 7, "HL-BOS", "Proposals, prices, agreements, billing setup."),
  ...db(
    "provisioning",
    "Provisioning",
    7,
    "HL-BOS",
    "Requests, work orders, factory authorizations, readiness.",
  ),
  ...db(
    "hlvs",
    "HLVS Factory",
    19,
    "HLVS",
    "The Software Factory — Product Intelligence Layer.",
  ),
  ...db("bti", "BTI", 14, "HL-BTI", "HL-BTI platform + analysis snapshots."),
  ...db(
    "intake",
    "Business Transformation Intake",
    1,
    "HL-BOS",
    "Public Business Transformation intake submissions (RLS-forced; anon writes via SECURITY DEFINER RPC only).",
  ),
  ...db(
    "barberos",
    "BarberOS Capability Spine + owned_website + client_crm + booking",
    19,
    "HL-BOS",
    "Module catalog, prerequisites, bundles, per-tenant capability toggle, the shop record, and the two modules behind that toggle: owned_website (a page the shop owns -- hours, services, prices, address, tap-to-call, booking link) client_crm (the client, their visits, the cut that was actually given, and the rhythm they come back on) and booking (who works when, what times are free, and an appointment book in which two people can never hold the same chair), each gated table-by-table by a trigger on the capability. Thirteen of the sixteen catalogued modules remain 'planned' or 'deferred' and cannot be enabled.",
    "live",
    "Production migration ledger read 2026-11-04: hlbos_0048-0058 applied. Booking and the operator console API are NOT applied anywhere. No customer shop is recorded",
  ),
  ...db(
    "transform_audit",
    "Shop Transformation Analysis Tool",
    8,
    "HL-BOS",
    "Pre-sale digital-presence audits: campaigns with per-campaign weighting, shop profiles layered on visibility.prospects, runs, append-only findings, confidence-gated dimension scores, recommendations and competitors.",
    "live",
    "Production migration ledger read 2026-11-04: hlbos_0049, 0054, 0055 and the audit API applied",
  ),

  ...db(
    "highlight",
    "HighlightAI Football",
    23,
    "HL-BOS",
    "Game film, plays, player tracks, detections, jersey readings, events, involvement, highlight candidates, clips, reels and exports — plus the consent records without which nothing leaves private. Written ONLY by the trusted worker path: no tenant write grant or policy exists on any vision output.",
  ),

  // Not via db(): that helper's evidence is the 2026-07-29 live census, which
  // predates this schema. Applied 2026-09-30; evidence below is its own.
  {
    id: "db.hype",
    kind: "database",
    name: "5-Star Hype Video (hype)",
    summary:
      "Hype projects, uploaded athlete media, the eight templates, generated hype packages, user profiles, and placeholder purchases and subscriptions. User-owned (auth.uid()), RLS enabled AND forced on all 7 tables. A minor's project cannot record consent without a named guardian; nothing leaves private without an explicit, consented share; generated packages, purchases and subscriptions have NO user insert grant; and a status cannot claim 'generated', 'exported' or 'awaiting payment' without the row that proves it.",
    maturity: "live",
    reuse: ["internal_only"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "hype",
    location: "hype schema",
    tags: ["schema", "postgres", "rls"],
    metrics: { tables: 7 },
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "migration 0051 verified from empty against a local PostgreSQL 16 (50 pgTAP assertions; each refusal mutation-checked); APPLIED to canonical production 2026-09-30 (CEO-approved), production fingerprint identical to the tested schema, refusals probed live and rolled back",
  },

  {
    id: "db.jerseysort",
    kind: "database",
    name: "JerseySort AI (jerseysort)",
    summary:
      "Events, photos and EXIF, AI and manual jersey-number detections, players and their numbers per team + season, hand tags, albums, favorites, the analysis job log, the review_queue view and three private storage buckets. Tenant-scoped via identity.has_permission, RLS enabled AND forced on all 14 tables, child rows pinned to their parent's tenant by composite foreign keys. A member cannot insert an AI detection or edit a reading's number or confidence; cannot move a photo to completed unless it was analysed; cannot give one number to two athletes in a season; and no bucket is public.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "jerseysort",
    location: "jerseysort schema",
    tags: ["schema", "postgres", "rls", "storage"],
    metrics: { tables: 14 },
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "migration 0052 verified from empty against a local PostgreSQL 16 (74 pgTAP assertions; 1180 across the suite, 0 failing; grant, status-guard and one-number rules each mutation-checked); UNAPPLIED to any project",
  },

  {
    id: "db.gallery",
    kind: "database",
    name: "Team galleries online (gallery)",
    summary:
      "The online copy of JerseySort's team galleries: galleries (link token, the team password's scrypt hash, brand, team), games and their web-size photos, and a wrong-password log for the guessing throttle; a private photo bucket and a public bucket holding only the per-game cover the photographer chose. Not API-exposed; anon and authenticated hold no privilege at all; RLS enabled AND forced with no policy; every function is the service role's alone (the team-gallery Edge Function). A photo's storage paths are pinned to its own gallery and game, and a cover must be one of the game's own photos. Its keys need no person: the pass-signing secret is generated by the database, and the publisher is the JerseySort that registered its key's fingerprint during a one-time connect window.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "gallery",
    location: "gallery schema",
    tags: ["schema", "postgres", "rls", "storage"],
    metrics: { tables: 4 },
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "migrations 0053 + 0054 verified from empty against a local PostgreSQL 16 (59 pgTAP assertions; 1239 across the suite, 0 failing; the cover rule mutation-checked); the team-gallery function run end to end against them, and JerseySort's Publish online driven through it in a real browser (20 checks); UNAPPLIED to any project",
  },

  {
    id: "db.review",
    kind: "database",
    name: "Photo review (review)",
    summary:
      "The private review area for photos before they go public: teams (the four to start, public pages by default), folders, send batches, photos with quality hints, and the one-time connect window for DateSort. The owner approves, rejects, renames or splits folders, moves photos, creates teams. A photo is public exactly when it is approved, in a folder filed under a team, and that team is public; public photos are copied to a public bucket and taken down again when they stop qualifying. Not API-exposed; anon and authenticated hold no privilege; RLS enabled AND forced with no policy; every function is the service role's alone (the media-review Edge Function); a private photo bucket and a public one. No email address is stored.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "review",
    location: "review schema",
    tags: ["schema", "postgres", "rls", "storage"],
    metrics: { tables: 5 },
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "migrations 0055 + 0057 verified from empty against a local PostgreSQL (97 pgTAP assertions; 1367 across the suite, 0 failing) and by the repository's own CI against the real Supabase stack (0055, 0056); the media-review function run end to end against them (50 checks) and driven through a real browser; UNAPPLIED to any project",
  },

  {
    id: "db.site",
    kind: "database",
    name: "Website page switches (site)",
    summary:
      "Which pages of 5starsportsmedia.com are switched on: 15 page groups (all off to start), the owner's on/off and coming-soon switches, and an anonymous count-only 'I'd like this' (a one-way fingerprint per visitor, page and day; no address, name or email). Not API-exposed; RLS enabled AND forced with no policy; service role only (the media-review Edge Function). The public list never carries a count.",
    maturity: "built_undeployed",
    reuse: ["internal_only"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    key: "site",
    location: "site schema",
    tags: ["schema", "postgres", "rls"],
    metrics: { tables: 2 },
    relationships: [{ kind: "owned_by", to: "repo.hl-bos-platform" }],
    evidence:
      "migration 0056 verified from empty against a local PostgreSQL (31 pgTAP assertions) and by the repository's own CI against the real Supabase stack; run end to end through the media-review function and a real browser; UNAPPLIED to any project",
  },

  ...db(
    "sceneflow",
    "SceneFlow AI",
    10,
    "HL-BOS",
    "Casts and the adults in them, reference photographs, stories, generated scenes, jobs, moderation events, credits and subscriptions. User-owned rather than tenant-owned (auth.uid()), RLS enabled AND forced on all 10 tables, with no platform-admin read path. Scenes, jobs, credits and subscriptions have NO insert or update grant for `authenticated` — a user cannot forge a generated image, mint a credit or award themselves an entitlement; UPDATE on scenes is granted at COLUMN level and covers `favorite` alone. The credit ledger and the moderation log are append-only by trigger, which holds against service-role too.",
  ),

  // ======================================================================
  // WORKFLOWS
  // ======================================================================
  ...workflow(
    "human-approval-gate",
    "Human Approval Gate",
    "The reusable gate before anything deploys, charges, publishes or provisions.",
    ["svc.workflows"],
  ),
  ...workflow(
    "factory-lifecycle",
    "Factory Lifecycle",
    "Creation order → prompt package → dev run → checkpoint/completion reports.",
    ["mod.hlvs-factory"],
    "HLVS",
  ),
  ...workflow(
    "blueprint-lifecycle",
    "Blueprint Lifecycle",
    "Draft → architecture review → approved (immutable) → superseded.",
    ["mod.blueprint-engine"],
  ),
  ...workflow(
    "engagement-lifecycle",
    "Engagement Lifecycle",
    "12-stage BTI engagement state machine with an analysis-only cap.",
    ["mod.bti-platform"],
    "HL-BTI",
  ),
  ...workflow(
    "provisioning-readiness",
    "Provisioning Readiness",
    "Deterministic readiness gating; stops at 'ready'.",
    ["svc.commerce-provisioning"],
  ),
  ...workflow(
    "conformance-review",
    "Conformance Review",
    "Deterministic pass/fail with a non-waivable failure list.",
    ["ai.conformance-engine"],
    "HLVS",
  ),
  ...workflow(
    "catalog-governance",
    "Catalog Governance",
    "Register-before-develop; every scan updates the catalog; the catalog is the source of truth.",
    ["pkg.catalog"],
    "Tooling",
  ),

  // ======================================================================
  // REPOSITORIES
  // ======================================================================
  {
    id: "repo.hl-bos-platform",
    kind: "repository",
    name: "hl-bos-platform",
    summary:
      "The canonical monorepo: 27 migrations, 8 edge functions, 3 apps, 3 packages, ~700+ tests. Default branch main, protected.",
    maturity: "live",
    reuse: ["internal_only"],
    owner: "Herman Legacy Platform",
    layer: "HL-BOS",
    location: "KeithVenuewise73/hl-bos-platform",
    tags: ["monorepo", "canonical"],
    relationships: [],
    evidence: "this repository",
  },
  {
    id: "repo.legacy-herman-platform",
    kind: "repository",
    name: "Legacy Herman Platform",
    summary:
      "The legacy estate's project (156 tables across hlvs/hscs_glp/dpi/public). Unreachable from current credentials; out of scope.",
    maturity: "legacy",
    reuse: ["internal_only", "deprecated"],
    owner: "Herman Legacy (legacy)",
    layer: "Legacy",
    location: "legacy project (unreachable)",
    tags: ["legacy", "out-of-scope"],
    relationships: [],
    evidence: "docs/architecture/current-state-audit.md",
  },
];

// ==========================================================================
// Small builders — keep the registry above readable and consistent.
// ==========================================================================

function sharedService(
  key: string,
  name: string,
  schema: string,
  tables: number,
  maturity: Asset["maturity"],
  reuse: Asset["reuse"],
  summary: string,
  provides: string[],
): Asset[] {
  return [
    {
      id: `svc.${key}`,
      kind: "shared_service",
      name,
      summary,
      maturity,
      reuse,
      owner: "Herman Legacy Platform",
      layer: "HL-BOS",
      location: `${schema} schema`,
      tags: ["shared", "spine"],
      metrics: { tables },
      relationships: [
        { kind: "owned_by" as const, to: "prod.hl-bos" },
        ...provides.map((to) => ({ kind: "provides" as const, to })),
      ],
      evidence: "live census 2026-07-29",
    },
  ];
}

function moduleAsset(
  key: string,
  name: string,
  schema: string,
  summary: string,
  uses: string[],
  layer: Asset["layer"] = "HL-BOS",
): Asset[] {
  return [
    {
      id: `mod.${key}`,
      kind: "module",
      name,
      summary,
      maturity: "live",
      reuse: ["reusable"],
      owner: layer === "HLVS" ? "HLVS" : "Herman Legacy Platform",
      layer,
      location: `${schema} schema`,
      tags: ["module", "engineering-registry"],
      relationships: [
        { kind: "owned_by" as const, to: "prod.hl-bos" },
        ...uses.map((to) => ({ kind: "uses" as const, to })),
      ],
      evidence:
        "discovery.module_catalog (23) exists; hlvs.modules registry is 0 rows (dormant) — pending registration",
    },
  ];
}

function capability(
  key: string,
  name: string,
  summary: string,
  uses: string[] = [],
): Asset[] {
  return [
    {
      id: `cap.${key}`,
      kind: "business_capability",
      name,
      summary,
      maturity: "reference",
      reuse: ["reusable", "commercial"],
      owner: "HLVS",
      layer: "HLVS",
      tags: ["capability"],
      relationships: [
        { kind: "owned_by" as const, to: "db.hlvs" },
        ...uses.map((to) => ({ kind: "uses" as const, to })),
      ],
      evidence: "hlvs.capabilities (10 seeded); docs/architecture/47",
    },
  ];
}

function industry(key: string, name: string, summary: string): Asset[] {
  return [
    {
      id: `ind.${key}`,
      kind: "industry_solution",
      name,
      summary,
      maturity: "reference",
      reuse: ["commercial", "reusable"],
      owner: "HLVS",
      layer: "HLVS",
      tags: ["industry-template"],
      relationships: [{ kind: "owned_by", to: "db.hlvs" }],
      evidence: "hlvs.industry_templates (7 seeded)",
    },
  ];
}

function api(
  key: string,
  name: string,
  schema: string,
  summary: string,
  layer: Asset["layer"] = "HL-BOS",
): Asset[] {
  return [
    {
      id: `api.${key}`,
      kind: "api",
      name,
      summary,
      maturity: "live",
      reuse: ["reusable"],
      owner: layer === "HLVS" ? "HLVS" : "Herman Legacy Platform",
      layer,
      location: `${schema} schema RPCs`,
      tags: ["rpc", "function-api"],
      relationships: [{ kind: "uses" as const, to: `db.${schema}` }],
      evidence: "SECURITY DEFINER RPC surface (schemas not PostgREST-exposed)",
    },
  ];
}

function edgeFn(
  key: string,
  name: string,
  summary: string,
  provides: string[],
  consumes: string[],
  maturity: Asset["maturity"],
  integrations: string[],
): Asset[] {
  return [
    {
      id: `fn.${key}`,
      kind: "edge_function",
      name,
      summary,
      maturity,
      reuse: ["reusable"],
      owner: "Herman Legacy Platform",
      layer: "HL-BOS",
      key,
      location: `supabase/functions/${key}`,
      tags: ["edge", "worker", ...integrations.map((i) => i.toLowerCase())],
      relationships: [
        { kind: "owned_by" as const, to: "repo.hl-bos-platform" },
        ...provides.map((to) => ({ kind: "provides" as const, to })),
        ...consumes.map((to) => ({ kind: "consumes" as const, to })),
      ],
      evidence: "supabase/functions; not deployed to HL-BOS Core (0 deployed)",
    },
  ];
}

function db(
  schema: string,
  name: string,
  tables: number,
  layer: Asset["layer"],
  summary: string,
  // A schema that has never been applied is not `live`, and the live census is
  // not evidence for it. Defaulting these keeps every existing call unchanged
  // while making it impossible to add an unapplied schema as "live" by
  // omission -- which is how `intake` came to be listed as live below.
  maturity: Asset["maturity"] = "live",
  evidence = "live census 2026-07-29 (100% RLS)",
): Asset[] {
  return [
    {
      id: `db.${schema}`,
      kind: "database",
      name: `${name} (${schema})`,
      summary,
      maturity,
      reuse: ["internal_only"],
      owner:
        layer === "HLVS"
          ? "HLVS"
          : layer === "HL-BTI"
            ? "HL-BTI"
            : "Herman Legacy Platform",
      layer,
      key: schema,
      location: `${schema} schema`,
      tags: ["schema", "postgres", "rls"],
      metrics: { tables },
      relationships: [{ kind: "owned_by", to: "prod.hl-bos" }],
      evidence,
    },
  ];
}

function workflow(
  key: string,
  name: string,
  summary: string,
  uses: string[],
  layer: Asset["layer"] = "HL-BOS",
): Asset[] {
  return [
    {
      id: `wf.${key}`,
      kind: "workflow",
      name,
      summary,
      maturity: "live",
      reuse: ["reusable"],
      owner:
        layer === "HLVS"
          ? "HLVS"
          : layer === "HL-BTI"
            ? "HL-BTI"
            : "Herman Legacy Platform",
      layer,
      tags: ["workflow", "governance"],
      relationships: uses.map((to) => ({ kind: "uses" as const, to })),
      evidence: "migrations; docs/architecture-audit/hlvs-phase-1-atlas",
    },
  ];
}

const FACTORY = mergeFactoryProducts(factoryProducts, new Set(ASSETS.map((a) => a.id)));

/** Factory entries that were left out of the catalog, and why. */
export const FACTORY_REJECTED: readonly string[] = FACTORY.rejected;
export const FACTORY_ASSET_IDS: ReadonlySet<string> = new Set(
  FACTORY.assets.map((a) => a.id),
);

export const CATALOG: Catalog = { assets: [...ASSETS, ...FACTORY.assets] };
