/**
 * npm discovery — finds reusable JavaScript/TypeScript packages and how many
 * people actually install them (weekly downloads are MEASURED, from the npm
 * registry). Pure: the fetch is injected so tests need no network.
 *
 * Reuses the GitHub matrix's categories as search words, and the existing
 * HLG portfolio matching to place each package in an area. Packages are
 * ranked by weekly downloads within an area. HLG suitability is NOT computed
 * for npm yet, and this says so rather than inventing a number.
 */
import { DISCOVERY_CATEGORIES } from "./discovery-matrix";
import {
  ALL_PORTFOLIOS,
  CORE_PORTFOLIOS,
  matchPortfolio,
  QUALIFICATION_THRESHOLD,
} from "./portfolios";

export const NPM_PAGE_SIZE = 250; // the registry's maximum
export const NPM_MAX_PAGES = 3;

export interface NpmPackage {
  name: string;
  version: string;
  description: string | null;
  keywords: string[];
  license: string | null;
  weeklyDownloads: number;
  monthlyDownloads: number;
  updated: string | null;
  /** Normalised https URL of the source repository, when the package declares one. */
  repositoryUrl: string | null;
  npmUrl: string;
  foundBy: { categoryKey: string; keyword: string }[];
}

export interface NpmPage {
  total: number;
  packages: Omit<NpmPackage, "foundBy">[];
}
export type NpmSearchFn = (
  text: string,
  from: number,
  size: number,
) => Promise<NpmPage>;

export interface NpmQueryOutcome {
  categoryKey: string;
  keyword: string;
  status: "ok" | "failed";
  total: number;
  obtained: number;
  error?: string;
}
export interface NpmRun {
  source: "npm";
  queries: NpmQueryOutcome[];
  packages: NpmPackage[];
}

/** `topic:invoicing` -> `invoicing`. Anything that is not a plain topic is skipped. */
export function keywordFor(qualifier: string): string | null {
  const m = /^topic:([a-z0-9-]+)$/.exec(qualifier);
  return m ? m[1]! : null;
}

export function npmSearchPlan(): { categoryKey: string; keyword: string }[] {
  const out: { categoryKey: string; keyword: string }[] = [];
  for (const c of DISCOVERY_CATEGORIES) {
    const k = keywordFor(c.qualifier);
    if (k) out.push({ categoryKey: c.key, keyword: k });
  }
  return out;
}

export function normaliseRepoUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const m = /github\.com[/:]([^/\s]+)\/([^/\s#]+?)(?:\.git)?(?:[#/].*)?$/i.exec(
    raw.trim(),
  );
  return m ? `https://github.com/${m[1]}/${m[2]}`.toLowerCase() : null;
}

export async function runNpmDiscovery(
  plan: readonly { categoryKey: string; keyword: string }[],
  search: NpmSearchFn,
  opts: {
    maxPages?: number;
    onProgress?: (run: NpmRun, done: number, total: number) => void;
  } = {},
): Promise<NpmRun> {
  const maxPages = opts.maxPages ?? NPM_MAX_PAGES;
  const found = new Map<string, NpmPackage>();
  const outcomes: NpmQueryOutcome[] = [];
  const snapshot = (): NpmRun => ({
    source: "npm",
    queries: [...outcomes],
    packages: [...found.values()],
  });

  for (const p of plan) {
    let total = 0,
      obtained = 0,
      error: string | undefined;
    try {
      for (let page = 0; page < maxPages; page++) {
        const res = await search(
          `keywords:${p.keyword}`,
          page * NPM_PAGE_SIZE,
          NPM_PAGE_SIZE,
        );
        total = res.total;
        for (const pkg of res.packages) {
          obtained++;
          const ref = { categoryKey: p.categoryKey, keyword: p.keyword };
          const ex = found.get(pkg.name);
          if (ex) ex.foundBy.push(ref);
          else found.set(pkg.name, { ...pkg, foundBy: [ref] });
        }
        if (res.packages.length < NPM_PAGE_SIZE || obtained >= total) break;
      }
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    outcomes.push({
      categoryKey: p.categoryKey,
      keyword: p.keyword,
      status: error ? "failed" : "ok",
      total,
      obtained,
      ...(error ? { error } : {}),
    });
    opts.onProgress?.(snapshot(), outcomes.length, plan.length);
  }
  return snapshot();
}

export interface NpmTriage {
  total: number;
  areas: Record<
    string,
    { label: string; count: number; top: (NpmPackage & { area: string })[] }
  >;
}

/** Place every package in an HLG area (same rules as GitHub), rank by weekly downloads. */
export function triageNpm(packages: readonly NpmPackage[], topN = 25): NpmTriage {
  const placed = packages.map((p) => {
    let area = "outside-core",
      best = 0;
    for (const def of CORE_PORTFOLIOS) {
      // The search keyword is NOT evidence of an area on npm: keywords are loose
      // ("integration" tags integration TESTS as readily as integration platforms,
      // which put @testing-library in Business Transformation). So no category
      // provenance — a package must say it in its own name, description or keywords.
      const m = matchPortfolio(
        {
          category: null,
          title: p.name,
          summary: p.description ?? "",
          topics: p.keywords,
        },
        def,
      );
      if (m.value > best) {
        best = m.value;
        area = def.key;
      }
    }
    if (best < QUALIFICATION_THRESHOLD) area = "outside-core";
    return { ...p, area };
  });
  const areas: NpmTriage["areas"] = {};
  for (const def of ALL_PORTFOLIOS) {
    const m = placed
      .filter((p) => p.area === def.key)
      .sort((a, b) => b.weeklyDownloads - a.weeklyDownloads);
    areas[def.key] = { label: def.label, count: m.length, top: m.slice(0, topN) };
  }
  return { total: packages.length, areas };
}

/** Waits between retries when npm says "too many requests" (HTTP 429) or has a hiccup (5xx). */
export const NPM_RETRY_DELAYS_MS = [5_000, 15_000, 45_000] as const;

export interface HttpResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

/**
 * GET a JSON document, slowing down and retrying on 429/5xx. Any other failure
 * is final. After the last retry the failure is reported, never hidden.
 * Pure: the fetch and the sleep are injected.
 */
export interface RetryOptions {
  /** Waits between retries. Default: NPM_RETRY_DELAYS_MS. */
  delays?: readonly number[];
  /** Who is answering, for the plain-English error. Default: "npm". */
  label?: string;
  /** Which HTTP statuses are worth waiting and retrying. Default: 429 and any 5xx. */
  retryOn?: (status: number) => boolean;
}

export async function fetchJsonWithRetry(
  get: () => Promise<HttpResponseLike>,
  sleep: (ms: number) => Promise<void>,
  opts: RetryOptions = {},
): Promise<unknown> {
  const delays = opts.delays ?? NPM_RETRY_DELAYS_MS;
  const label = opts.label ?? "npm";
  const retryOn = opts.retryOn ?? ((st: number) => st === 429 || st >= 500);
  for (let attempt = 0; ; attempt++) {
    const res = await get();
    if (res.ok) return res.json();
    if (!retryOn(res.status) || attempt >= delays.length) {
      throw new Error(`${label} answered HTTP ${res.status}`);
    }
    await sleep(delays[attempt]!);
  }
}
