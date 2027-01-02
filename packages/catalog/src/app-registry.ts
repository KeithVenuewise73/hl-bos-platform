/**
 * THE ENTERPRISE APPLICATION REGISTRY.
 *
 * Every Herman Legacy application — platform apps, executive tooling, vertical
 * products, external web properties, government systems, and the legacy estate —
 * is recorded here with its operational facts: repository, branch, environment,
 * deployment status, URLs, Supabase project, version, health, dependencies,
 * reusable modules, Software Factory integration, and executive owner.
 *
 * Governance rule (Phase IX): an application must never exist outside this
 * registry. The `assertAppsRegistered` reconciliation proves every workspace app
 * has a record; the Recovery Report (Phase IX docs) is the evidence base for the
 * external and legacy entries.
 *
 * HONESTY (Principle 10): URLs, deployment status and health are RECORDED from
 * verifiable evidence, never asserted. A value we could not verify is `null` with
 * a stated reason — we do not invent a production URL, a health status, or a
 * deployment that did not happen. `deploymentStatus: "unknown"` means exactly
 * that: not reachable from the tools available at inventory time.
 */

export type AppCategory =
  | "platform"
  | "executive_tooling"
  | "vertical_product"
  | "web_property"
  | "government"
  | "legacy";

export type DevStatus =
  "live" | "built_undeployed" | "prototype" | "planned" | "legacy" | "external";

export type DeployStatus = "deployed" | "not_deployed" | "external_hosted" | "unknown";

export type AppHealth = "green" | "yellow" | "red" | "unknown";

export type AppEnvironment = "production" | "staging" | "local" | "none" | "unknown";

export interface ApplicationRecord {
  key: string;
  name: string;
  description: string;
  category: AppCategory;
  /** owner/repo, or a note when there is no accessible repository. */
  repository: string;
  /** GitHub owner / hosting org. */
  owner: string;
  /** The business owner accountable for the application. */
  executiveOwner: string;
  /** Default or active working branch. */
  currentBranch: string;
  environment: AppEnvironment;
  developmentStatus: DevStatus;
  deploymentStatus: DeployStatus;
  productionUrl: string | null;
  stagingUrl: string | null;
  localUrl: string | null;
  /** Supabase project ref, or null when the app uses none / is unknown. */
  supabaseProject: string | null;
  version: string | null;
  health: AppHealth;
  hosting: string;
  dependencies: string[];
  /** Reusable @hl-bos/catalog module keys this app is (or would be) built from. */
  reusableModules: string[];
  softwareFactoryIntegration: string;
  notes: string;
  evidence: string;
}

const CORE = "mvvtngiopdrgiedjmhfb"; // HL-BOS Core (verified via Supabase org)
const REPO = "KeithVenuewise73/hl-bos-platform";

/**
 * The registry. Monorepo apps are verified from the workspace; external and
 * legacy entries are from the Phase IX Enterprise Asset Recovery inventory
 * (GitHub repo metadata + verified CNAMEs + Supabase org listing).
 */
export const APPLICATIONS: ApplicationRecord[] = [
  // ======================================================================
  // PLATFORM
  // ======================================================================
  {
    key: "hl-bos",
    name: "HL-BOS (Business Operating System)",
    description:
      "The shared multi-tenant platform every product is assembled from — 27 migrations, 124 tables, 17 schemas, 100% RLS. The spine, not a deployed app.",
    category: "platform",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "main",
    environment: "production",
    developmentStatus: "live",
    deploymentStatus: "deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: null,
    supabaseProject: CORE,
    version: "27 migrations",
    health: "green",
    hosting: "Supabase (HL-BOS Core, us-west-2)",
    dependencies: ["Supabase Postgres 17"],
    reusableModules: ["identity_core", "events_bus", "workflows", "entitlements"],
    softwareFactoryIntegration: "Provides the shared spine the Factory assembles onto.",
    notes:
      "Database platform is live; the edge runtime is not yet deployed (CEO/ops gate).",
    evidence: "Supabase org 'Herman Legacy Software Ventures'; migrations 0001-0027",
  },

  // ======================================================================
  // EXECUTIVE TOOLING
  // ======================================================================
  {
    key: "executive-portal",
    name: "Herman Legacy Executive Portal",
    description:
      "Secure, read-only, cloud-deployable executive operating system over the Enterprise Catalog, Software Factory and intelligence engines. The CEO's daily interface.",
    category: "executive_tooling",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "feat/herman-legacy-executive-portal",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4300",
    supabaseProject: CORE,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet (Coolify configured, not deployed)",
    dependencies: [
      "@hl-bos/catalog",
      "@hl-bos/transformation-intelligence",
      "@supabase/ssr",
    ],
    reusableModules: ["identity_core"],
    softwareFactoryIntegration:
      "Consumes @hl-bos/catalog (Factory) + @hl-bos/transformation-intelligence read-only.",
    notes:
      "Deploy workflow has never run (0 runs). Staging deployment awaits CEO Coolify authorization.",
    evidence: "apps/executive-portal; GitHub Actions deploy.yml run count = 0",
  },
  {
    key: "herman-legacy-digital",
    name: "Herman Legacy Digital",
    description:
      "The customer-facing AI-powered Business Transformation company (hermanlegacydigital.com): a public marketing + assessment-intake site and an authenticated client portal. Assembled on HL-BOS — reuses the portfolio, VisibilityAI, HL-BTI, customer lifecycle, HL-BOS identity and the Executive Portal deployment pattern; introduces no duplicate identity/CRM/workflow/portal systems.",
    category: "web_property",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/hlvs-architectural-assessment-ltqs1b",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4400",
    supabaseProject: CORE,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet (Coolify pattern configured, not deployed)",
    dependencies: [
      "@hl-bos/catalog",
      "@hl-bos/transformation-intelligence",
      "@supabase/ssr",
    ],
    reusableModules: ["identity_core"],
    softwareFactoryIntegration:
      "Public projection + client portal over @hl-bos/catalog (portfolio) and @hl-bos/transformation-intelligence (customer lifecycle, reference implementations).",
    notes:
      "Release 1 built and validated (build + tests green); not deployed. DNS to hermanlegacydigital.com awaits CEO authorization.",
    evidence: "apps/herman-legacy-digital (Phase 6, Release 1); not deployed",
  },
  {
    key: "hscs-website",
    name: "HSCS Marketing Website",
    description:
      "The public HSCS marketing site (Herman Supply Chain Solutions — Transportation & Operations Consulting), implementing the approved HSCS Commercial Launch Phase 1 Baseline (docs/products/hscs-*). Milestone 2A delivers the application foundation, the Design System tokens in code, the shared header/nav/footer, and the homepage only — no assessment intake, no Supabase, no analytics.",
    category: "web_property",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Herman Supply Chain Solutions",
    currentBranch: "claude/hscs-website-homepage-v1",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4600",
    supabaseProject: null,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet (not deployed)",
    dependencies: ["Next.js 16", "React 19"],
    reusableModules: [],
    softwareFactoryIntegration:
      "None — public marketing site rendering the approved Phase 1 Baseline copy and design; not assembled from Factory modules.",
    notes:
      "Milestone 2A (application foundation + homepage) only: Design System tokens in code, shared header/responsive nav/footer, homepage sections S1–S11, plus honest /request-an-assessment and /coming-soon pages (no fake form, no fabricated success). Remaining service/industry pages and the assessment intake are intentionally not built. Local format/lint/typecheck/test/build green; not deployed.",
    evidence:
      "apps/hscs-website; Milestone 2A implementation PR; local build + tests green; not deployed",
  },
  {
    key: "venture-studio",
    name: "Herman Legacy Venture Studio (HLVS V2)",
    description:
      "Internal, authenticated executive opportunity-intelligence app: capture opportunity → evidence → evaluate → deterministic HL-BOS reuse analysis → advisory recommendation → authoritative CEO decision → read-only Factory readiness. Assembled on HL-BOS — reuses @hl-bos/catalog and @hl-bos/venture-studio, HL-BOS identity, and the Executive Portal deployment pattern. V2-1: no external connectors; no duplicate identity/CRM/workflow systems.",
    category: "executive_tooling",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/hlvs-v2-foundation",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4500",
    supabaseProject: CORE,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet (Coolify pattern configured, not deployed)",
    dependencies: ["@hl-bos/catalog", "@hl-bos/venture-studio", "@supabase/ssr"],
    reusableModules: ["identity_core"],
    softwareFactoryIntegration:
      "Reads the hlvs Software Factory for readiness preview only; V2-1 creates no Factory work. Reuse analysis computed over @hl-bos/catalog.",
    notes:
      "V2-1 foundation: app + @hl-bos/venture-studio package + vstudio migration 0029 (applied to production) + pgTAP. B1 CEO Notebook adds notebook entries over vstudio.notes (migration 0030, UNAPPLIED pending CEO approval). App tests + build green; pgTAP CI-verified.",
    evidence:
      "apps/venture-studio (HLVS V2); migration 0029 applied to production; 0030 (CEO Notebook) written UNAPPLIED; not deployed",
  },
  {
    key: "highlightai-football",
    name: "HighlightAI Football",
    description:
      "Upload a football game, name an athlete by jersey colour and number, and get back the plays he was in and a highlight reel of them. A player detection, tracking, play-segmentation and highlight-generation platform aimed at youth and high-school film (Hudl exports, Veo, press box, end zone, phone). Assembled on HL-BOS: reuses identity, tenancy, permissions, audit, events and storage metadata; adds the `highlight` schema and the @hl-bos/highlight-football engine.",
    category: "vertical_product",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/highlightai-football-build-n1sz9s",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    // 4601, not 4600: the ATS Resume Optimizer already answers on 4600, and two
    // local apps that cannot run at the same time is a defect the Control Center
    // would surface as "not running" with no explanation.
    localUrl: "http://localhost:4601",
    supabaseProject: CORE,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet (web on Vercel/Coolify; GPU worker needs a separate CUDA host)",
    dependencies: ["@hl-bos/highlight-football", "next", "react"],
    reusableModules: ["identity_core"],
    softwareFactoryIntegration:
      "None. Built directly on the HL-BOS spine; creates no Factory work.",
    notes:
      "RUNS IN DEMO MODE. The football intelligence engine (269 tests), the `highlight` schema (migration 0049, 66 pgTAP assertions), the 14 screens plus an AI debug view (38 tests) and the Python CV worker (77 tests) are built and green locally. No computer-vision model is installed or trained, no real game film has been processed, and migration 0049 has not been applied to any Supabase project. Every screen carries a non-dismissible banner saying the football is synthetic; there is deliberately no fallback from live mode to demo mode.",
    evidence:
      "packages/highlight-football, apps/highlightai-football, services/highlight-cv, supabase/migrations 0049 + supabase/tests/49; local build, lint, typecheck and tests green; not deployed",
  },
  {
    key: "barberos-cockpit",
    name: "Barbershop Transformation Cockpit",
    description:
      "The internal operator console for the BarberOS managed service, and the first application on this platform to call a barberos_* RPC at all. Fifteen screens over the existing public.barberos_* and public.barberos_audit_* RPCs: pipeline board, prospect intake, campaigns, audit runs with evidence labelling, the discovery call, the catalog-bounded proposal builder, the sale, onboarding a sold shop into its own tenant, capability delivery, the shop's owned page, the client book, the retention call list, the capability catalog and reporting. It adds no schema and no second implementation of anything: RLS, tenancy, permissions, audit logging and the catalog's honesty rules stay the only authority.",
    category: "vertical_product",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/lucid-cori-pt5820",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4700",
    supabaseProject: CORE,
    version: "0.1.0",
    health: "unknown",
    hosting: "none (static export; apps/barberos-cockpit/Dockerfile serves it)",
    dependencies: ["@supabase/supabase-js"],
    reusableModules: ["identity_core", "barberos", "transform_audit"],
    softwareFactoryIntegration:
      "None. It is a UI over RPCs that already exist; it creates no Factory work and introduces no engine of its own.",
    notes:
      "NOT DEPLOYED. It depends on migration 0073 (the cockpit API), which is applied to no project, so the catalog reads, shop upsert, capability enablement and onboarding screens would fail against production today. The audit API it also uses was applied on 2026-09-17. Nothing here sends an email or an SMS, and no revenue, traffic, ranking or conversion figure is shown because the platform holds none.",
    evidence:
      "apps/barberos-cockpit; migration 0073 UNAPPLIED; unit tests in src/lib/model.test.ts and pgTAP in supabase/tests/56_barberos_cockpit_api.sql",
  },
  {
    key: "ats-resume-optimizer",
    name: "ATS Resume Optimizer",
    description:
      "Compares a job posting against a master resume, matches every requirement to real evidence from the candidate's own material, scores the fit on an internal model, and generates a tailored ATS-friendly resume in which every sentence is traceable to a source fact. The product principle is enforced in code, not in a prompt: optimize aggressively, fabricate nothing.",
    category: "executive_tooling",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/ats-resume-optimizer-dc3nh3",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4600",
    supabaseProject: CORE,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet",
    dependencies: ["@hl-bos/ats-resume"],
    reusableModules: [],
    softwareFactoryIntegration:
      "None. The engine (@hl-bos/ats-resume) is a standalone capability package with no platform dependencies, so it can be reused by any future product without pulling in identity or tenancy.",
    notes:
      "Storage is a local JSON file; the PostgreSQL schema (migration 0048, ats) is written and verified against a local PostgreSQL 16 but is UNAPPLIED to any project, and the Supabase-backed store is not built. The app says so on its Settings page. Claude is optional: with no API key the built-in rules engine runs every feature. 76 unit tests plus an end-to-end verification against the running app.",
    evidence:
      "apps/ats-resume-optimizer + packages/ats-resume; migration 0048 written UNAPPLIED; verified by running the app (generate, edit, validate, export)",
  },
  {
    key: "ace-hub",
    name: "ACE Hub",
    description:
      "The always-on part of the AI Collaboration Engine: AI clients connect with their own key to receive and return work, a worker runs on a timer under spend limits, and a CEO page approves, stops and reports.",
    category: "executive_tooling",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/festive-clarke-d241v0",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: null,
    supabaseProject: null,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet (Dockerfile ready for Coolify)",
    dependencies: ["@hl-bos/ace", "@hl-bos/agency-os"],
    reusableModules: [],
    softwareFactoryIntegration:
      "Uses the Collaboration Engine (@hl-bos/ace). No live AI client has connected.",
    notes: "Deploying it needs the CEO's approval.",
    evidence: "apps/ace-hub",
  },
  {
    key: "sceneflow",
    name: "SceneFlow",
    description:
      "Direct a scene, or plan a story, from your own photographs: cast, focus pair, interaction, intimacy ceiling, reciprocal affection, setting, wardrobe and mood, with the prompt composed on the server from the structured choices and never accepted from the browser. Deliberately a SEPARATE APP from the Development Control Center: the console can run git, pnpm and PowerShell and therefore may only ever listen on localhost, while this carries no command surface beyond the local image worker and can be opened from a phone on the home network behind an access code.",
    category: "executive_tooling",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/sceneflow-ai-mvp-rcshk4",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4100",
    // Deliberately null: migration 0050 is written and unapplied, and this app
    // stores nothing outside the machine it runs on.
    supabaseProject: null,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet",
    dependencies: ["@hl-bos/sceneflow"],
    reusableModules: [],
    softwareFactoryIntegration:
      "None. The engine (@hl-bos/sceneflow) is a standalone capability package with no platform dependencies; this app is its interface and stores nothing outside the operator's own machine.",
    notes:
      "PRIVATE TOOL, not a product for sale — that scope is what makes the open-weight model licences usable. It composes the instruction and produces NO IMAGE: no image model is connected. Access is guarded by a code in .sceneflow/access-code.txt, enforced in Node middleware so a locked request is never rendered at all; the first version of that gate lived in the layout and leaked the page in the response payload, which is why there is a verification script that reads the served bytes. Photographs stay under .sceneflow/, which is gitignored. Guessing the code is throttled (three free attempts, then doubling to a thirty-second ceiling, the right code refused mid-wait), because a code with unlimited guesses is not a lock once the app is reachable from outside the house. Away-from-home access is over Tailscale, detected by reading the machine's own 100.64.0.0/10 address rather than running anything; it is deliberately NOT a public web address.",
    evidence:
      "apps/sceneflow + packages/sceneflow; 16/16 access checks and 16/16 director checks against the running app (scripts/local-test/verify-sceneflow-access.cjs, verify-sceneflow-director.cjs); no model checkpoint has ever been loaded",
  },
  {
    key: "hype-video",
    name: "5-Star Hype Video",
    description:
      "5-Star Sports Media's hype video builder for youth, high-school and amateur athletes: create a project, upload a photo or clip, enter the athlete's details, pick one of eight templates and six tones, and get a complete, fact-checked hype package — title, 15- and 30-second scripts, voiceover, caption, hashtags, on-screen text, an AI video prompt, an AI music prompt and a sponsor line — to download as text, Markdown or JSON.",
    category: "vertical_product",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/5-star-hype-video-mvp-ki3a6g",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4602",
    // Deliberately null: migration 0051 is applied to canonical production,
    // but this app does not connect to it yet — it still stores projects and
    // media only on the machine it runs on.
    supabaseProject: null,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet",
    dependencies: ["@hl-bos/hype-video"],
    reusableModules: [],
    softwareFactoryIntegration:
      "None yet. The engine (@hl-bos/hype-video) is a standalone capability package with no platform dependencies, so AthleteHuddle, HomeHuddle, HighlightAI or Venuewise can reuse the writer, the fabrication guard and the export format without pulling in this app.",
    notes:
      "Listens on 127.0.0.1 only; projects and uploads live in .hype-video/ (gitignored). Parent/guardian consent is required up front for under-18 athletes, and every project is private. Every package, from the built-in template writer or from Claude, passes a fabrication guard (no number, honour or recruiting claim the user did not enter) and a keyword content screen before it is saved; the guard was mutation-tested. NOTHING RENDERS video, music or voice — those buttons are shown switched off with the reason — and payments are not connected. No AI key is configured, so packages are template-written and labelled 'not AI'.",
    evidence:
      "apps/hype-video + packages/hype-video; 46/46 end-to-end checks against the running app (scripts/local-test/verify-hype-video.cjs); migration 0051 APPLIED to canonical production 2026-09-30, app not yet connected to it",
  },
  {
    key: "jersey-sort",
    name: "JerseySort AI",
    description:
      "Sports photo organization for parents, photographers, teams, schools and media companies: upload a game's photos and JerseySort files every photo under every jersey number in it, by event and date, with a fast review queue for uncertain readings, player profiles tied to a number for one team and season, search, filters, favorites, albums and ZIP download of the untouched originals.",
    category: "vertical_product",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/jerseysort-ai-mvp",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4603",
    // Deliberately null: migration 0052 is written and tested but unapplied,
    // and the app stores everything on the machine it runs on.
    supabaseProject: null,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet",
    dependencies: ["@hl-bos/jersey-sort"],
    reusableModules: [],
    softwareFactoryIntegration:
      "None yet. The engine (@hl-bos/jersey-sort) is a standalone capability package: the ImageAnalysisProvider boundary, the jersey-vs-scoreboard rules, the confidence bands and the search parser are reusable by HighlightAI, 5-Star Sports Media galleries or Venuewise without this app.",
    notes:
      "Listens on 127.0.0.1 only; email/password accounts with an organization per sign-up; the database and photos live in .jersey-sort/ (gitignored) and images are served only through an organization-checked route. No Anthropic key is configured, so numbers are read by local OCR (Tesseract), labelled as such, and every OCR reading goes to review because OCR cannot tell a jersey from a sign. Claude vision is wired behind the provider boundary but has never been run against the live API. Nothing is invented: a provider that cannot run marks the photo failed with the reason.",
    evidence:
      "apps/jersey-sort + packages/jersey-sort; 85/85 end-to-end checks against the running app (scripts/local-test/verify-jersey-sort.cjs); load-tested at 300 photos through the browser and 14,000 in the database; migration 0052 verified locally, UNAPPLIED",
  },
  {
    key: "date-sort",
    name: "DateSort",
    description:
      "Organizes the master photo library before photos reach JerseySort: choose a folder of loose camera photos (Canon JPG/CR2/CR3, PNG, HEIC), scan it read-only, and see every photo grouped by the day it was taken from its camera EXIF date (DateTimeOriginal, then CreateDate; never the edit time), with dates estimated from the file time clearly labelled. Later steps add date galleries, event names and copy-only export to dated event folders.",
    category: "executive_tooling",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/determined-carson-ro82be",
    environment: "local",
    developmentStatus: "prototype",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4604",
    // None by design: DateSort has no database, no account and no network.
    supabaseProject: null,
    version: "0.1.0",
    health: "unknown",
    hosting: "local only (127.0.0.1); started by DateSort.bat or the Control Center",
    dependencies: ["@hl-bos/date-sort"],
    reusableModules: [],
    softwareFactoryIntegration:
      "None. Deliberately independent of JerseySort: it imports none of JerseySort's code, and JerseySort imports none of its.",
    notes:
      "Step 1 of 4 (scan and report) only. Scanning is read-only by construction: one file in the engine touches the disk and can only list, stat and open for reading, enforced by a source test. Canon CR3 and HEIC capture dates are read by DateSort's own metadata readers, checked against ExifTool on real Canon files. Nothing is copied, renamed or created yet: galleries, event names and copy-only export are Steps 2-3.",
    evidence:
      "apps/date-sort + packages/date-sort; engine tests against real Canon EOS M50 CR3 / EOS 350D CR2 files agree with ExifTool; end-to-end browser checks (scripts/local-test/verify-date-sort.cjs) fingerprint every source file before and after each scan",
  },
  {
    key: "game-cut",
    name: "Game Cut",
    description:
      "Turns two whole-game camera recordings (two phones on the glass, one behind each goalie) into one broadcast-style video that follows the play from one end of the ice to the other, or cuts highlights from a typed list of times using the camera that saw each moment best. Shows exactly what it picked before anything is made, checks the drive has room before a long job starts, runs as a background job that survives closing the page, and can be stopped without leaving a half-written file.",
    category: "executive_tooling",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/nifty-archimedes-m9gbmv",
    environment: "local",
    developmentStatus: "prototype",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4605",
    // None by design: Game Cut has no database, no account and no network.
    supabaseProject: null,
    version: "0.1.0",
    health: "unknown",
    hosting: "local only (127.0.0.1); started by the Control Center",
    dependencies: ["@hl-bos/game-cut"],
    reusableModules: [],
    softwareFactoryIntegration:
      "None. Independent of DateSort and JerseySort; it imports none of their code.",
    notes:
      "Proven only on MADE-UP two-camera recordings with known sounds and movements, not yet on a real game: loudness and movement stand in for where the puck is, so a loud board hit at the far end can pull the picture to the wrong end. The Windows file windows and Show-in-folder are written but not yet run on Windows by CI. Needs ffmpeg (free), looked for on the PATH and in the usual install places. Reads the videos where they are; nothing is uploaded.",
    evidence:
      "apps/game-cut + packages/game-cut; driven in a real browser end to end (plan, make a draft, reload, highlights, refusals) on made-up recordings; the alignment mistake that picked 107 s instead of 7.3 s was found by the end-to-end test and fixed",
  },
  {
    key: "control-center",
    name: "CEO Development Control Center",
    description:
      "The permanent, localhost-only executive console (build/test/merge/approve without a terminal). Deliberately NOT internet-exposed — it shells out to git/pnpm.",
    category: "executive_tooling",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "main",
    environment: "local",
    developmentStatus: "live",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "scripts\\control-center.bat (local)",
    supabaseProject: CORE,
    version: "0.1.0",
    health: "green",
    hosting: "localhost only (by design — never exposed)",
    dependencies: ["@hl-bos/catalog", "git", "pnpm"],
    reusableModules: [],
    softwareFactoryIntegration: "Surfaces the Catalog + Factory governance to the CEO.",
    notes: "Must remain local-only; has a command surface and no auth.",
    evidence: "apps/control-center; CLAUDE.md operating contract",
  },

  {
    key: "shop-pages",
    name: "Shop Pages (BarberOS owned_website server)",
    description:
      "Serves a shop's published owned_website page to the public internet. The SAME handler the Supabase `site` function runs -- it imports it rather than copying it -- deployed where HTML is not rewritten to text/plain, and where pages live at /<slug> instead of /functions/v1/site/<slug>.",
    category: "vertical_product",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/shop-transformation-barber-os-ntwb2n",
    environment: "production",
    developmentStatus: "live",
    deploymentStatus: "deployed",
    productionUrl: "https://shops.hermanlegacydigital.com",
    stagingUrl: null,
    localUrl: "deno run apps/shop-pages/server.ts (see README)",
    supabaseProject: CORE,
    version: "0.1.0",
    health: "green",
    hosting:
      "Coolify (self-hosted), from apps/shop-pages/Dockerfile with the repository root as build context; address decided 2026-09-11 as shops.hermanlegacydigital.com (one CNAME on that subdomain)",
    dependencies: ["barberos.published_site()", "barberos.published_sitemap()"],
    reusableModules: ["_shared/barberos/site_server", "_shared/barberos/site_render"],
    softwareFactoryIntegration:
      "The delivery half of the Shop Transformation Analysis Tool: the audit finds a shop has no website, this serves the one it gets.",
    notes:
      "Reads two read-only RPCs with the ANON key; no service-role key and no write path at any depth. DEPLOYED 2026-09-11 from commit a5dc6cd and verified live from production: /robots.txt 200 text/plain with the configured sitemap URL, /sitemap.xml 200 application/xml, and a slug with no page 404 as text/html -- the same response Supabase rewrote to text/plain, arriving here as real HTML with our own CSP. Let's Encrypt issued without intervention. NOT yet true: the only shop with the capability enabled is our own test shop, its page is currently `unpublished`, so the sitemap is an empty urlset and nobody has read a real page.",
    evidence:
      "apps/shop-pages + supabase/functions/_shared/barberos/site_server.ts; 35-check end-to-end, 8 of them on this exact root-path shape",
  },

  {
    key: "barbershop",
    name: "BarberOS (the shop's app)",
    description:
      "The first surface a barbershop signs into and operates itself. Until this existed BarberOS had a capability spine, a real module and a page on the internet, and no way for the shop to touch any of it -- PostgREST exposes only `public`, and every write function lives in `barberos`. Migration 0056 opened that door; this is what walks through it.",
    category: "vertical_product",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "claude/shop-transformation-barber-os-ntwb2n",
    environment: "production",
    developmentStatus: "live",
    deploymentStatus: "deployed",
    productionUrl: "https://app.hermanlegacydigital.com",
    stagingUrl: null,
    localUrl: "http://localhost:4400",
    supabaseProject: CORE,
    version: "0.1.0",
    health: "green",
    hosting:
      "Coolify (self-hosted), from apps/barbershop/Dockerfile with the repository root as build context, port 4400. Deployed 2026-09-13 at app.hermanlegacydigital.com -- `shops.` serves the barber's customers, `app.` serves the barber.",
    dependencies: [
      "public.barberos_my_shops()",
      "public.barberos_site()",
      "public.barberos_save_site()",
      "public.barberos_publish()",
      "public.barberos_clients()",
      "public.barberos_client()",
      "public.barberos_save_client()",
      "public.barberos_record_visit()",
      "public.barberos_clients_due()",
      "public.barberos_barbers()",
      "public.barberos_slots()",
      "public.barberos_book()",
      "public.barberos_day_sheet()",
    ],
    reusableModules: [],
    softwareFactoryIntegration:
      "The customer end of the Shop Transformation Analysis Tool: the audit finds the shop, the call scopes the work, the proposal sells it, and this is what they are actually given.",
    notes:
      "Holds NO service-role key and cannot hold one usefully: every request is made as the signed-in barber with the publishable key, so RLS and identity.has_permission() decide what happens. It has no authorization logic of its own -- it asks barberos_my_shops() what the person may do and draws its controls from the answer, and an unrecognised permission reads as false. Deliberately WITHOUT the dev-role bypass the Executive Portal has: a bypass that must be correctly guarded is one that can be incorrectly guarded, and this holds a customer's own data. The API it calls is LIVE in HL-BOS Core (0056 applied 2026-09-13, fingerprint-verified, and exercised against production: a signed-in stranger sees no shops and is refused every write). DEPLOYED 2026-09-13 and verified serving from production: /login returns 200 text/html carrying the sign-in form, / redirects an unauthenticated visitor to /login, and the page does NOT carry the 'not pointed at a BarberOS database' warning -- so the build-time public variables were inlined correctly. Its data path was proved end to end beforehand: a real test barber (hl-test-shop) signed in over HTTPS and called the API over PostgREST as themselves, built a page, priced and deleted services and published -- and the page was served at shops.hermanlegacydigital.com as real HTML. The React in front of that path was NOT working when it first shipped and is the most instructive bug in this app's history: a static `script-src 'self'` blocked Next's own inline hydration payload, so the page rendered perfectly, React never attached a single handler, and the sign-in form fell through to a native submit that reloaded /login. A clean build, a green deploy and a 200 carrying the form all agreed it worked. Serving a form is not the same as the form working. Fixed by minting a per-request nonce in middleware and forcing the root layout dynamic, and verified against the live site: two requests return two different nonces, and all fourteen script tags -- including the three carrying `self.__next_f.push` -- are stamped with the one in that response's own header. A repo-wide test now fails any app whose script-src admits neither a nonce nor 'unsafe-inline'. Since 2026-09-13 the app also carries the CLIENT SCREENS behind migration 0058: add a client, record the cut that was actually given, and read a timeline that shows lifetime value next to the visits that have no price recorded. A client with fewer than three visits is shown as having no known rhythm, in words, rather than a guess. THE APPOINTMENT BOOK follows it (migration 0059, built and awaiting approval): a day sheet, a rota, and a two-click booking flow in which every list of free times arrives with the database's own sentence saying why it is what it is -- 'no working hours have been set for this barber yet' is not the same screen as a full day, and rendering both as an empty list is how a shop stops believing the software. The slot list is rendered on the SERVER, so the reason and the times arrive in the same HTML and cannot come apart. The write controls on the client screens are now gated on `manage_clients`, which 0058 shipped without: a viewer was being offered 'Add a client' and refused by the database after pressing it.",
    evidence:
      "apps/barbershop + migrations 0056/0058/0059; 117 pgTAP assertions on the API surface, the client record and the book, 83 unit tests on the mappings, and two end-to-end runs (17 and 26 checks) written as the shop owner through the permission-checked functions",
  },

  // ======================================================================
  // VERTICAL PRODUCTS (HL-BOS)
  // ======================================================================
  {
    key: "hl-bti",
    name: "HL-BTI App",
    description:
      "Authenticated cloud-persistent BTI front end — a thin RLS-trusting client over the public bti_* RPCs. The reference shape for future product UIs.",
    category: "vertical_product",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "HSCS Consulting",
    currentBranch: "main",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4200",
    supabaseProject: CORE,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet",
    dependencies: ["@hl-bos/bti-engine", "@supabase/supabase-js"],
    reusableModules: ["bti_platform", "scoring_engine", "discovery_engine"],
    softwareFactoryIntegration: "Product assembled from the bti_platform composition.",
    notes: "Static export; talks to public.bti_* RPCs with the anon key.",
    evidence: "apps/hl-bti; migration 0027 public API",
  },
  {
    key: "hl-bti-alpha",
    name: "HL-BTI Alpha (demo)",
    description:
      "Offline, browser-storage demo of the same deterministic engine. Maps 1:1 to future bti.* RPCs; shares @hl-bos/bti-engine so the math cannot drift.",
    category: "vertical_product",
    repository: REPO,
    owner: "KeithVenuewise73",
    executiveOwner: "HSCS Consulting",
    currentBranch: "main",
    environment: "local",
    developmentStatus: "built_undeployed",
    deploymentStatus: "not_deployed",
    productionUrl: null,
    stagingUrl: null,
    localUrl: "http://localhost:4100",
    supabaseProject: null,
    version: "0.1.0",
    health: "unknown",
    hosting: "none yet",
    dependencies: ["@hl-bos/bti-engine"],
    reusableModules: ["bti_platform", "scoring_engine"],
    softwareFactoryIntegration: "Demonstrates the bti_platform composition offline.",
    notes: "localStorage only; no backend.",
    evidence: "apps/hl-bti-alpha",
  },

  // ======================================================================
  // GOVERNMENT
  // ======================================================================
  {
    key: "hscs-glp",
    name: "HSCS Government Logistics Platform (HSCS-GLP)",
    description:
      "AI-powered Government Logistics Intelligence & Contract Management Platform for Herman Supply Chain Solutions. The real-world counterpart to the Government Intelligence module.",
    category: "government",
    repository: "KeithVenuewise73/HSCS-GLP (private)",
    owner: "KeithVenuewise73",
    executiveOwner: "Herman Supply Chain Solutions",
    currentBranch: "main",
    environment: "unknown",
    developmentStatus: "prototype",
    deploymentStatus: "unknown",
    productionUrl: null,
    stagingUrl: null,
    localUrl: null,
    supabaseProject: null,
    version: null,
    health: "unknown",
    hosting: "unknown (private repo; hosting not connected to this session)",
    dependencies: ["(not inventoried — private repo not in session scope)"],
    reusableModules: [],
    softwareFactoryIntegration:
      "Candidate to converge onto HL-BOS Government Intelligence; not yet governed by the Factory.",
    notes:
      "Private repo, last pushed 2026-07-24. Deployment, URLs and env require CEO to grant access.",
    evidence: "GitHub repo metadata (KeithVenuewise73/HSCS-GLP)",
  },

  // ======================================================================
  // EXTERNAL WEB PROPERTIES (GitHub Pages / Vercel)
  // ======================================================================
  webProperty(
    "hermanlegacygroup",
    "Herman Legacy Group (site)",
    "hermanlegacygroup",
    "hermanlegacygroup.com",
    "The Herman Legacy Group corporate site.",
    "Keith Herman (CEO)",
  ),
  webProperty(
    "hermanlegacyfoundation",
    "Herman Legacy Foundation (site)",
    "hermanlegacyfoundation",
    "hermanlegacyfoundation.org",
    "The Herman Legacy Foundation site.",
    "Keith Herman (CEO)",
  ),
  webProperty(
    "ddhhomeservices",
    "DDH Home Services (site)",
    "ddhhomeservices.com",
    "ddhhomeservices.com",
    "DDH Home Services marketing site.",
    "DDH Home Services",
  ),
  webProperty(
    "homehuddle",
    "HomeHuddle (site)",
    "homehuddle",
    "venuewise.net",
    "HomeHuddle — 'powered by Venuewise'. CNAME resolves to venuewise.net.",
    "Herman Legacy Software Ventures",
  ),
  webProperty(
    "5starsportsmedia",
    "5 Star Sports Media (site)",
    "5star-sports-media",
    "5starsportsmedia.com",
    "5 Star Sports Media site.",
    "5 Star Sports Media",
  ),
  webProperty(
    "5starcommunityevents",
    "5 Star Community Events (site)",
    "5starcommunityevents",
    "5starcommunityevents.com",
    "5 Star Community Events site.",
    "5 Star",
  ),
  webProperty(
    "laurieandlew",
    "Laurie & Lew Community Network (site)",
    "laurieandlewcommunitynetwork",
    "laurieandlewcommunitynetwork.org",
    "Laurie & Lew Community Network site.",
    "Laurie & Lew Community Network",
  ),
  {
    key: "5stargrowthsolutions",
    name: "5 Star Growth Solutions (site)",
    description: "5 Star Growth Solutions marketing site (GitHub Pages).",
    category: "web_property",
    repository: "KeithVenuewise73/5stargrowthsolutions",
    owner: "KeithVenuewise73",
    executiveOwner: "5 Star Growth Solutions",
    currentBranch: "main",
    environment: "production",
    developmentStatus: "external",
    deploymentStatus: "external_hosted",
    productionUrl: null,
    stagingUrl: null,
    localUrl: null,
    supabaseProject: null,
    version: null,
    health: "unknown",
    hosting: "GitHub Pages",
    dependencies: [],
    reusableModules: [],
    softwareFactoryIntegration: "None — static site, outside the Factory.",
    notes:
      "GitHub Pages enabled; custom domain (CNAME) not captured at inventory time — verify the exact URL with the CEO.",
    evidence: "GitHub repo metadata (has_pages=true); CNAME unread",
  },
  {
    key: "herman-supply-chain",
    name: "Herman Supply Chain (site)",
    description: "Herman Supply Chain public site (GitHub Pages).",
    category: "web_property",
    repository: "KeithVenuewise73/herman-supply-chain",
    owner: "KeithVenuewise73",
    executiveOwner: "Herman Supply Chain Solutions",
    currentBranch: "main",
    environment: "production",
    developmentStatus: "external",
    deploymentStatus: "external_hosted",
    productionUrl: null,
    stagingUrl: null,
    localUrl: null,
    supabaseProject: null,
    version: null,
    health: "unknown",
    hosting: "GitHub Pages",
    dependencies: [],
    reusableModules: [],
    softwareFactoryIntegration: "None — static site, outside the Factory.",
    notes:
      "GitHub Pages enabled; custom domain (CNAME) not captured at inventory time — verify the exact URL with the CEO.",
    evidence: "GitHub repo metadata (has_pages=true); CNAME unread",
  },
  {
    key: "coaches-huddle-chrismazzu",
    name: "CoachesHuddle — Chris Mazzu (Vercel)",
    description:
      "CoachesHuddle for Chris Mazzu Hockey Clinics — 'powered by Venuewise'. Public registration, schedule sync, family notifications.",
    category: "web_property",
    repository: "KeithVenuewise73/coaches-huddle-chrismazzu",
    owner: "KeithVenuewise73",
    executiveOwner: "Herman Legacy Software Ventures (Venuewise)",
    currentBranch: "main",
    environment: "production",
    developmentStatus: "external",
    deploymentStatus: "deployed",
    productionUrl: "https://coaches-huddle-chrismazzu.vercel.app",
    stagingUrl: null,
    localUrl: null,
    supabaseProject: null,
    version: null,
    health: "unknown",
    hosting: "Vercel",
    dependencies: ["Venuewise platform"],
    reusableModules: [],
    softwareFactoryIntegration:
      "A live Venuewise-powered vertical — a convergence candidate for HL-BOS.",
    notes: "Live Vercel deployment per GitHub-reported homepage.",
    evidence: "GitHub repo homepage: coaches-huddle-chrismazzu.vercel.app",
  },

  // ======================================================================
  // LEGACY — the original HLVS Venture Studio
  // ======================================================================
  {
    key: "hlvs-venture-studio",
    name: "HLVS Venture Studio (original / legacy)",
    description:
      "The original Herman Legacy Venture Studio. Recovery result: NOT found as an accessible GitHub repository. It survives only as a legacy Supabase project that is unreachable from current credentials.",
    category: "legacy",
    repository: "not found (no accessible repository)",
    owner: "Herman Legacy (legacy)",
    executiveOwner: "Keith Herman (CEO)",
    currentBranch: "unknown",
    environment: "unknown",
    developmentStatus: "legacy",
    deploymentStatus: "unknown",
    productionUrl: null,
    stagingUrl: null,
    localUrl: null,
    supabaseProject: null,
    version: null,
    health: "unknown",
    hosting: "unknown (legacy Supabase project not in the accessible org)",
    dependencies: [],
    reusableModules: [],
    softwareFactoryIntegration:
      "Its correct patterns were generalized into HL-BOS (hlvs schema, migration 0025); the legacy estate is out of scope.",
    notes:
      "Legacy project ref bkfsjhhclbqrhaolvhmz is NOT listed under the accessible Supabase org — unreachable and out of scope with open security findings. Do not touch without an approved plan.",
    evidence:
      "Supabase org listing (legacy ref absent); docs/architecture/current-state-audit.md; registry.ts prod.hlvs-venture-studio",
  },
];

function webProperty(
  key: string,
  name: string,
  repo: string,
  domain: string,
  description: string,
  executiveOwner: string,
): ApplicationRecord {
  return {
    key,
    name,
    description,
    category: "web_property",
    repository: `KeithVenuewise73/${repo}`,
    owner: "KeithVenuewise73",
    executiveOwner,
    currentBranch: "main",
    environment: "production",
    developmentStatus: "external",
    deploymentStatus: "external_hosted",
    productionUrl: `https://${domain}`,
    stagingUrl: null,
    localUrl: null,
    supabaseProject: null,
    version: null,
    health: "unknown",
    hosting: "GitHub Pages",
    dependencies: [],
    reusableModules: [],
    softwareFactoryIntegration: "None — static site, outside the Factory.",
    notes: "GitHub Pages enabled; custom domain verified from the repo CNAME.",
    evidence: `GitHub repo metadata (has_pages=true); CNAME=${domain}`,
  };
}

export function applicationByKey(key: string): ApplicationRecord | undefined {
  return APPLICATIONS.find((a) => a.key === key);
}

export function applicationsByCategory(category: AppCategory): ApplicationRecord[] {
  return APPLICATIONS.filter((a) => a.category === category);
}

export interface RegistryReconciliation {
  ok: boolean;
  /** Workspace app directory names with no registry record — the governance gap. */
  unregistered: string[];
}

/**
 * Governance: prove every workspace app directory has a registry record. The
 * registry `key` must match the `apps/<key>` directory name for monorepo apps.
 */
export function reconcileWorkspaceApps(appDirs: string[]): RegistryReconciliation {
  const keys = new Set(APPLICATIONS.map((a) => a.key));
  const unregistered = appDirs.filter((d) => !keys.has(d));
  return { ok: unregistered.length === 0, unregistered };
}
