/**
 * The Herman Legacy software portfolio.
 *
 * DELIBERATELY HONEST. Most of these products do not exist yet, and this file
 * says so rather than rendering an invented health bar next to a name.
 *
 * HL-BOS principle 10: "Never invent successful runs, messages, payments, AI
 * results, customer interactions, or operational metrics." A pipeline view that
 * shows SalonAI as "healthy" when SalonAI has no code would break that on the
 * CEO's home screen -- the worst possible place for the platform to lie.
 *
 * A product moves off `not-started` when it has code in this repository.
 */

export type Stage =
  "not-started" | "development" | "testing" | "preview" | "production";

export interface Product {
  name: string;
  stage: Stage;
  /** Plain-English truth about where this actually is. */
  status: string;
  /** null until something real ships. Never a placeholder version number. */
  version: string | null;
  /** Where its code lives, if anywhere. */
  location: string | null;
}

export const PORTFOLIO: readonly Product[] = [
  {
    name: "HLG Instant Site Builder",
    stage: "development",
    status:
      "Phase 3A built and tested in the console (branch feat/professional-services-scale-foundation, not merged): professional services added through a vertical registry; Business Profiles with verified facts; private internal drafts for HLG Business Transformation and HSCS; batch demo builds of up to 10 leads. Phase 2 demo sites for contractors, salons/barbers and restaurants/bars are unchanged. Private previews only; nothing is published. Copy uses the template writer until an Anthropic key is added.",
    version: null,
    location: "this repository (packages/site-builder, console /presence/[id]/demo)",
  },
  {
    name: "HLG Presence Scanner",
    stage: "development",
    status:
      "Built and tested in the console: market scans from a pasted list or Google Places, safe website inspection (or a saved homepage copy), an evidence-backed Opportunity Score (presence-opportunity-0.2.0, now with professional services), Lead Board with batch selection, Lead Card and CSV export. Google search needs a Places key (your decision). Not yet run against a live market; leads are stored on this computer.",
    version: null,
    location: "this repository (packages/presence-scanner, console /presence)",
  },
  {
    name: "HL-BOS",
    stage: "development",
    status:
      "Phase 2 (identity, tenancy, permissions, audit) is merged. The database is built and tested but has never been applied to a live project.",
    version: null,
    location: "this repository",
  },
  {
    name: "HL-BTI (Business Transformation Intelligence)",
    stage: "development",
    status:
      "First product built by the HL-BOS Software Factory (PCO #1). The `bti` schema, executive scoring engine, engagement lifecycle, delivery/ROI and CEO dashboard are built and tested (47 database + 11 edge tests, green locally). Never applied to a live project; no live customer engagement yet.",
    version: null,
    location: "this repository (supabase/migrations 0026, _shared/bti)",
  },
  {
    name: "HLVS Venture Studio",
    stage: "production",
    status:
      "Live in the legacy Supabase project, built before HL-BOS. Not managed from here, and this console cannot see it.",
    version: null,
    location: "legacy project (not reachable from this console)",
  },
  {
    name: "HLVS Venture Studio (V2, this repository)",
    stage: "development",
    status:
      "Built and tested in this repository (apps/venture-studio) and merged. It finds open-source opportunities on GitHub and npm, sorts them into the areas HLG works in (service-business OS, website agencies, sports and calendars, photos, highlight and hype video, venues and events, logistics) and shows shortlists on a Discovery page. Real results are saved: 73,855 GitHub repositories and 48,599 npm packages. Runs on this computer only, started from the Start button in 'Your software'. NOT DEPLOYED anywhere, and its database tables are empty: shortlists are advice, and the market questions (size, customers, pricing, competitors) are not yet researched. Fetching fresh GitHub results needs a one-time read-only GitHub key, which the page walks through.",
    version: null,
    location: "this repository (apps/venture-studio, packages/venture-studio)",
  },
  {
    name: "HSCS Government Logistics",
    stage: "production",
    status:
      "Live in the legacy Supabase project. 74 tables. Not managed from here, and this console cannot see it.",
    version: null,
    location: "legacy project (not reachable from this console)",
  },
  {
    name: "AI Asset Recovery",
    stage: "production",
    status:
      "Live in the legacy Supabase project, with an open security finding (tables readable by any signed-in user).",
    version: null,
    location: "legacy project (not reachable from this console)",
  },
  {
    name: "ATS Resume Optimizer",
    stage: "development",
    status:
      "Built in this repository and proven by running it: the engine parses a resume and a posting, matches every requirement to real evidence, scores the fit, generates a tailored resume and writes real DOCX and PDF files. An unsupported claim cannot reach an exported file — that was tested by editing a line to an invented $250M P&L and confirming the export dropped it. Storage is a local JSON file; the PostgreSQL schema (migration 0048) is written and verified against a local PostgreSQL 16 but is UNAPPLIED, and nothing is deployed.",
    version: null,
    location: "this repository (apps/ats-resume-optimizer, packages/ats-resume)",
  },
  {
    name: "Shop Transformation Analysis Tool",
    stage: "development",
    status:
      "The pre-sale audit of a barbershop, the discovery call and the proposal. Built in this repository (migrations 0049/0050/0054/0055). The production migration ledger read on 2026-11-04 shows all four applied. The Shop Analysis page is in this console. Recorded in September 2026 and not rechecked since: a 50-shop Western New York list imported, 40 shops analysed, and no shop called or sent a proposal.",
    version: null,
    location:
      "this repository (apps/control-center, supabase/functions/_shared/transform_audit)",
  },
  {
    name: "BarberOS",
    stage: "development",
    status:
      "One line of code now holds the shop's app (booking, barbers, rota, client records), the public shop page and the operator console. The production migration ledger read on 2026-11-04 shows the capability catalog, shop page and client record applied. Booking and the operator console's database functions are NOT applied anywhere. Recorded 2026-09-17 and not rechecked: the 45 findings in the 40 stored audits carry no evidence link, so the scores are inference. A deployment of the shop app and shop pages was recorded on 2026-09-13; that hosting has not been checked since and is not claimed to be running. No customer shop exists.",
    version: null,
    location:
      "this repository (apps/barbershop, apps/shop-pages, apps/barberos-cockpit)",
  },
  {
    name: "SalonAI",
    stage: "not-started",
    status:
      "Planned as the second ServiceOS vertical, reusing the BarberOS capability catalog with a different starter bundle. No code yet.",
    version: null,
    location: null,
  },
  {
    name: "LandscapeAI",
    stage: "not-started",
    status: "Planned. No code yet.",
    version: null,
    location: null,
  },
  {
    name: "FleetHuddle",
    stage: "not-started",
    status: "One integration point exists in the legacy project. No HL-BOS code yet.",
    version: null,
    location: null,
  },
  {
    name: "CoachAI",
    stage: "not-started",
    status: "Planned. No code yet.",
    version: null,
    location: null,
  },
  {
    name: "HighlightAI Football",
    stage: "development",
    status:
      "The football intelligence engine, the `highlight` database schema and the web app are built and tested locally (269 engine tests, 38 app tests, 66 database assertions, 77 worker tests \u2014 green). The app runs and every screen renders, but it runs in DEMO mode over a synthetic game: no real film has been uploaded, no computer-vision model is installed, and nothing has been applied to a live project.",
    version: null,
    location:
      "this repository (packages/highlight-football, apps/highlightai-football, services/highlight-cv, supabase/migrations 0049)",
  },
  {
    name: "SceneFlow AI",
    stage: "development",
    status:
      "The continuation engine is built and tested (204 tests): cast understanding, CharacterLock, SceneLock inheritance, the spatial map, the interaction graph, reciprocal affection, the story planner, the continuity engine and server-side prompt composition \u2014 plus the real-person safety boundary, which is enforced code and was verified by disabling it and watching tests fail. NOTHING GENERATES IMAGES: there is no image provider and no moderation provider in this repository, and the engine refuses to run without the latter. The database schema (migration 0050, 10 tables) is written and verified against a local PostgreSQL 16 — 1056 pgTAP assertions across the whole suite, 0 failing — and is UNAPPLIED to any project. Scoped as a PRIVATE TOOL, not a product for sale, which is what makes the free model licences usable; the credit and subscription code is built but dormant. SceneFlow is now its own app (apps/sceneflow) rather than a page in this console, because the console can run git and package managers and so may only ever listen on this machine, while SceneFlow runs nothing but the local image worker and can therefore be opened from a phone on the home network. Press Start SceneFlow on the console's SceneFlow page and it shows the address and the access code to type. Away from home works through Tailscale: install it on the PC and the phone, sign into both, and the console shows a second address that works from anywhere — deliberately a private network rather than a public web address, so nothing on the internet can reach the photographs. The director's chair works today: build a cast, direct a moment and watch the safety boundary refuse what it should — verified in a real browser against the running app, 16/16 checks, plus 16/16 checks that the access code actually keeps a stranger out of the served bytes. It composes the instruction but produces NO IMAGE: no model is connected, and the only thing still unknown is what graphics card this machine has, which the console answers.",
    version: null,
    location:
      "this repository (apps/sceneflow, packages/sceneflow, services/sceneflow-local)",
  },
  {
    name: "5-Star Hype Video (5-Star Sports Media)",
    stage: "development",
    status:
      "Built in this repository and proven by running it in a real browser (46/46 end-to-end checks): create a project, upload a photo or clip, enter the athlete's details, pick one of eight templates and six tones, and get the full hype package — title, 15- and 30-second scripts, voiceover, caption, hashtags, on-screen text, an AI video prompt, an AI music prompt and a sponsor line — then download it. Every package is checked before it is saved: it may not state a number, an honour or a college offer the family did not enter, and contact details are refused. That check was tested by planting 'Undefeated. 12-0.' in the writer and watching 20 tests fail. Parent/guardian consent is required up front for under-18 athletes; projects are private and stored on this computer only. Written by a built-in template writer (not AI) until an Anthropic key is added, then by Claude with the same checks. NOTHING RENDERS A VIDEO, MUSIC OR A VOICE: those buttons are shown switched off with the reason, and payments are not connected. The database schema (migration 0051) was verified against a local PostgreSQL 16 — 1106 pgTAP assertions across the whole suite, 0 failing — and is APPLIED to canonical production (HL-BOS Core) on 2026-09-30 under CEO approval, applied on its own and verified: the production schema's fingerprint matches the tested one exactly, and a rolled-back probe on production confirmed every refusal holds. The app itself still stores projects on this computer; switching it to the database is the next step.",
    version: null,
    location:
      "this repository (apps/hype-video, packages/hype-video, supabase/migrations 0051)",
  },
  {
    name: "JerseySort AI",
    stage: "development",
    status:
      "Built in this repository and proven by running it in a real browser (85/85 end-to-end checks, every step of the brief): sign in, create an event, upload a batch (JPG, PNG and real iPhone-style HEIC; originals kept byte for byte; duplicates and fake files refused), watch analysis progress, see photos grouped by jersey number, review the uncertain ones with keyboard shortcuts, correct numbers, create a player and connect #24 to them for a team and season, open their gallery, search ('24', 'Dominic Herman', 'October 3'), favorite, and download selected photos as a ZIP. Scoreboards and yard markers are kept out of the jersey galleries. Load-tested at 300 camera-size photos through the browser and 14,000 photos in the database (every page under 0.2 s). ANALYSIS TODAY IS LOCAL OCR, not AI: no Anthropic key is set, so Tesseract on this computer reads the numbers, and because it cannot tell a jersey from a sign every reading it makes goes to review. On generated test photos it filed 27 of 31 numbers; on real action photos it will miss far more. Claude vision is built in and switches on when a key is added (the key saved in DateSort is used, so it is pasted once); it has not been run against the real API. Games now also arrive from DateSort: its 'Find jersey numbers' button starts JerseySort if needed and opens an import page with the date, sport and name filled in; the game folder's photos are brought in without uploading, and the folder is left unchanged. Accounts and photos live on this computer. The Supabase schema (migration 0052: 14 tables, row-level security, three private storage buckets) is written and verified against a local PostgreSQL 16 — 1180 pgTAP assertions across the whole suite, 0 failing — and is UNAPPLIED to any project. Team galleries (built, proven in a real browser, 29/29 checks): the photographer gives a team or group a private, branded gallery of the games they tick, opened with a link and a team password; visitors see only those games and can download originals or a ZIP; changing the password, switching the link off or making a new link locks people out. Publish online (built, proven in a real browser against the real gallery service code, 20/20 checks): JerseySort connects once by key fingerprint, the photographer picks one public cover per game, and each game's photos go up at web size (about 2400 px) to the team-gallery service for 5starsportsmedia.com; switching a gallery off here switches it off online at once. NOT LIVE: migrations 0053 + 0054 and the team-gallery function are unapplied and undeployed, pending CEO approval; the website pages are the next step.",
    version: null,
    location:
      "this repository (apps/jersey-sort, packages/jersey-sort, supabase/migrations 0052)",
  },
  {
    name: "DateSort",
    stage: "development",
    status:
      "Built in this repository and used by the CEO on his own cards and phones. Scans a camera card or folder and groups every photo and video by the day it was taken (the camera's own date, never the edit time), copies each day into its own folder without ever moving, changing or overwriting an original (every copy is checked byte for byte), can name a day's sport with Claude from small previews, and sends a day to the website's private review area (photos, and short clips up to 5 minutes converted to a small web video; nothing is public until the owner approves it). iPhones: one button brings in short clips, photos and game footage from a plugged-in iPhone into a folder per named phone, only what is new, with Windows' own copy-error box closed automatically. A phone is treated as shared unless marked 'only for 5 Star'; for a shared phone only the days the owner ticks are copied, and a copy request that names no days is refused. Videos are sorted by length: longer than 5 minutes means a game recording and moves to Game Footage. Proven by unit tests, a real-browser check with a stand-in phone, and Windows CI runs that copy through the real Windows Shell from an iPhone-like folder. NOT proven by CI: the real iPhone connection itself (only the CEO's phone can); the CEO ran it on his iPhone 13 Pro and sent his short clips to review. Not built in DateSort itself: thumbnails (moving photos between games and suggested splits by time live on the website's review page). Nothing here is a standalone product for other people yet (no installer, licence, trial or automatic updates)",
    version: null,
    location:
      "this repository (apps/date-sort, packages/date-sort, scripts/DateSort.bat)",
  },
  {
    name: "Game Cut",
    stage: "development",
    status:
      "Built in this repository and proven in a real browser on MADE-UP two-camera game recordings with known sounds and movements, and since run by the CEO on one real hockey game. Choose two whole-game videos (nothing is uploaded; they are read where they are) and get one broadcast-style video that follows the play from one end of the ice to the other, leaving out long quiet stretches; or type a list of times (12:34 big hit) and get highlights, using whichever camera saw each moment best. It shows exactly what it picked before anything is made, checks the drive has room before a long job starts, runs as a background job that survives closing the page, can be stopped (nothing half-finished is left), and offers a quick Draft quality for a first look. Loudness and movement only stand in for where the puck is, so a loud board hit at the far end can pull the picture to the wrong end; the first real result is a draft to judge. The Windows file windows and Show-in-folder are written but have not been run on Windows by CI. Needs ffmpeg, which is looked for on the PATH and in the usual install places. FIRST REAL GAME: the CEO ran it on a real hockey game and rates the result about 7 out of 10 (his words, one game, no automated check behind it): mostly true to the action, but it missed one big hit. The missed moment can be added by typing its time.",
    version: null,
    location: "this repository (apps/game-cut, packages/game-cut)",
  },
  {
    name: "Venuewise",
    stage: "not-started",
    status: "Planned. No code yet.",
    version: null,
    location: null,
  },
];

export const PORTFOLIO_NOTE =
  "Only HL-BOS is built and managed from this console. The legacy products are live but were built before HL-BOS and are not connected to it. Everything marked 'No code yet' genuinely has none — this console will not show a health bar for software that does not exist.";
