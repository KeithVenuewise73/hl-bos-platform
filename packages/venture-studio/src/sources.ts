/**
 * Discovery source registry — IN-CODE.
 *
 * Powers the read-only "source status" page. A source is `connected` ONLY when
 * something in this repository really fetches from it: GitHub and npm (the
 * Fetch buttons on the Discovery page), and GitLab, PyPI, Docker Hub and
 * Hugging Face (connectors.ts, run by scripts/technical-discovery.mts).
 * `restricted` means automated collection has not been cleared for that site,
 * so nothing here fetches from it. Neither it nor `not_connected` produces data
 * on its own — never a fabricated count. Results are not yet stored in the
 * database; that needs a migration and the CEO's approval.
 */

export type SourceTier = "public" | "auth" | "sensitive";
export type SourceStatus = "not_connected" | "connected" | "restricted";

export interface DiscoverySource {
  key: string;
  name: string;
  tier: SourceTier;
  /** Why the tier — drives the connect order and the legal posture. */
  posture: string;
  status: SourceStatus;
}

/** Commercial sites are read by a researcher, not by code. */
const EVIDENCE =
  "Not connected automatically. Records arrive only as researched evidence files in .hlbos/commercial/.";

const commercial = (
  key: string,
  name: string,
  status: "not_connected" | "restricted" = "restricted",
): DiscoverySource => ({
  key,
  name,
  tier: status === "restricted" ? "sensitive" : "public",
  posture:
    status === "restricted"
      ? `${EVIDENCE} Automated collection is not cleared under the site's terms.`
      : EVIDENCE,
  status,
});

/** The sources from the architecture, plus the commercial sites researched by hand. */
export const DISCOVERY_SOURCES: DiscoverySource[] = [
  {
    key: "github",
    name: "GitHub",
    tier: "public",
    posture:
      "Public search. Fetched from the Discovery page with a one-time read-only key (or the gh tool).",
    status: "connected",
  },
  {
    key: "npm",
    name: "npm (JavaScript/TypeScript packages)",
    tier: "public",
    posture:
      "Public registry search with real weekly install counts. No sign-in needed.",
    status: "connected",
  },
  {
    key: "gitlab",
    name: "GitLab",
    tier: "public",
    posture:
      "Public project search, no sign-in. Collected by the technical discovery script; no button in the app yet.",
    status: "connected",
  },
  {
    key: "pypi",
    name: "PyPI (Python packages)",
    tier: "public",
    posture:
      "LOOKUP ONLY: PyPI has no search API, so only packages named in advance are checked. Run by the technical discovery script.",
    status: "connected",
  },
  {
    key: "docker_hub",
    name: "Docker Hub",
    tier: "public",
    posture:
      "Public image search with pull counts, no sign-in. Collected by the technical discovery script.",
    status: "connected",
  },
  {
    key: "hugging_face",
    name: "Hugging Face",
    tier: "public",
    posture:
      "Public search of model, dataset and app names, no sign-in (rate limited). Collected by the technical discovery script.",
    status: "connected",
  },
  {
    key: "hacker_news",
    name: "Hacker News",
    tier: "public",
    posture: "Algolia HN API; public.",
    status: "not_connected",
  },
  {
    key: "arxiv",
    name: "arXiv (AI research)",
    tier: "public",
    posture: "Public export API.",
    status: "not_connected",
  },
  {
    key: "uspto",
    name: "USPTO",
    tier: "public",
    posture: "Public patent data API.",
    status: "not_connected",
  },
  {
    key: "sbir_sttr",
    name: "SBIR/STTR",
    tier: "public",
    posture: "Public federal award data.",
    status: "not_connected",
  },
  {
    key: "grants",
    name: "Grants.gov",
    tier: "public",
    posture: "Public grant listings API.",
    status: "not_connected",
  },
  {
    key: "oss",
    name: "Open-source repositories",
    tier: "public",
    posture: "Public metadata.",
    status: "not_connected",
  },
  {
    key: "reddit",
    name: "Reddit",
    tier: "auth",
    posture: "OAuth + rate limits.",
    status: "not_connected",
  },
  {
    key: "product_hunt",
    name: "Product Hunt",
    tier: "auth",
    posture: "API token required.",
    status: "not_connected",
  },
  {
    key: "yc",
    name: "Y Combinator",
    tier: "auth",
    posture: "Directory access; rate-limited.",
    status: "not_connected",
  },
  {
    key: "indie_hackers",
    name: "IndieHackers",
    tier: "sensitive",
    posture: "ToS-sensitive; no official API.",
    status: "not_connected",
  },
  {
    key: "startup_dbs",
    name: "Startup databases",
    tier: "sensitive",
    posture: "Commercial licensing likely required.",
    status: "not_connected",
  },
  commercial("software_advice", "Software Advice"),
  commercial("capterra", "Capterra"),
  commercial("getapp", "GetApp"),
  commercial("g2", "G2"),
  commercial("trustradius", "TrustRadius"),
  commercial("alternativeto", "AlternativeTo"),
  commercial("apple_app_store", "Apple App Store", "not_connected"),
  commercial("google_play", "Google Play"),
  commercial("appsumo", "AppSumo"),
  commercial("acquire", "Acquire.com"),
  commercial("flippa", "Flippa"),
];

export function sourceByKey(key: string): DiscoverySource | undefined {
  return DISCOVERY_SOURCES.find((s) => s.key === key);
}
