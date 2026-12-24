/**
 * Technical discovery — GitLab, PyPI, Docker Hub and Hugging Face public APIs.
 * Pure: the fetch, the clock and the sleep are injected.
 *
 * Honesty rules:
 *   * A source that could not be asked (rate limit, outage, unexpected answer)
 *     is `unavailable` with a reason, and its record count is `null`, never 0.
 *   * `ok` with zero records means the source answered and had nothing.
 *   * PyPI has NO search API. Only packages named by the caller are looked up.
 *   * Metrics are only the numbers the source returned. Nothing is estimated,
 *     filtered for relevance, scored or ranked here.
 *   * De-duplication is on the canonical record URL only.
 */
import { NPM_RETRY_DELAYS_MS } from "./npm-discovery.ts";

export const TECHNICAL_SOURCES = [
  "gitlab",
  "pypi",
  "docker_hub",
  "hugging_face",
] as const;
export type TechnicalSourceKey = (typeof TECHNICAL_SOURCES)[number];

export const TECHNICAL_PAGE_SIZE = 20;
/** The longest a source's "come back later" is waited for before giving up. */
export const MAX_RETRY_WAIT_MS = 120_000;

export interface FetchResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
  headers?: { get(name: string): string | null };
}
export type FetchLike = (url: string) => Promise<FetchResponseLike>;

export interface TechnicalQuery {
  query: string;
  /** Exact PyPI package names to look up for this query (PyPI cannot search). */
  pypiPackages?: readonly string[];
}

export interface TechnicalRecord {
  source: TechnicalSourceKey;
  kind: "repository" | "package" | "container-image" | "model" | "dataset" | "space";
  name: string;
  url: string;
  description: string | null;
  license: string | null;
  updatedAt: string | null;
  fetchedAt: string;
  metrics: {
    stars?: number;
    forks?: number;
    pulls?: number;
    downloads?: number;
    likes?: number;
  };
  tags: string[];
  /** Every query that surfaced this record. */
  foundBy: string[];
}

export interface TechnicalOutcome {
  source: TechnicalSourceKey;
  query: string;
  endpoint: string;
  status: "ok" | "not_found" | "unavailable";
  /** null when unavailable: we do not know what the source holds. */
  returned: number | null;
  /** The source's own total of matches, when it says. */
  totalReported: number | null;
  error?: string;
}

export interface SourceReport {
  source: TechnicalSourceKey;
  status: "ok" | "partial" | "unavailable" | "not_run";
  lookups: number;
  failedLookups: number;
  /** Unique records obtained; null when nothing could be learned. */
  records: number | null;
  note: string;
}

export interface TechnicalRun {
  startedAt: string;
  queries: TechnicalQuery[];
  sources: SourceReport[];
  outcomes: TechnicalOutcome[];
  records: TechnicalRecord[];
}

export interface TechnicalOptions {
  sleep?: (ms: number) => Promise<void>;
  now?: () => Date;
  pageSize?: number;
  /** Waits between retries when the source gives no wait time of its own. */
  retryDelays?: readonly number[];
}

type Hit = Omit<TechnicalRecord, "fetchedAt" | "foundBy">;
interface Parsed {
  hits: Hit[];
  total: number | null;
}
interface Lookup {
  source: TechnicalSourceKey;
  query: string;
  endpoint: string;
  /** Throws when the body is not the shape the source documents. */
  parse(body: unknown, header: (name: string) => string | null): Parsed;
  /** A 404 means "no such item" (named lookup), not a fault. */
  notFoundIsAnswer?: boolean;
}

type Json = Record<string, unknown>;
const obj = (v: unknown): Json =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {};
const text = (v: unknown, max = 240): string | null =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;
const strings = (v: unknown): string[] =>
  Array.isArray(v)
    ? v.filter((x): x is string => typeof x === "string").slice(0, 10)
    : [];
const metric = <K extends string>(key: K, v: unknown): Partial<Record<K, number>> =>
  typeof v === "number" ? ({ [key]: v } as Record<K, number>) : {};

function list(v: unknown): Json[] {
  if (!Array.isArray(v)) throw new Error("unexpected response shape");
  return v.map(obj);
}
function required(v: unknown): string {
  if (typeof v !== "string" || !v) throw new Error("unexpected response shape");
  return v;
}

function gitlabLookup(query: string, size: number): Lookup {
  return {
    source: "gitlab",
    query,
    endpoint:
      `https://gitlab.com/api/v4/projects?search=${encodeURIComponent(query)}` +
      `&order_by=star_count&sort=desc&per_page=${size}`,
    parse(body, header) {
      const total = header("x-total");
      return {
        total: total ? Number(total) : null,
        hits: list(body).map((p) => ({
          source: "gitlab",
          kind: "repository",
          name: required(p["path_with_namespace"]),
          url: required(p["web_url"]),
          description: text(p["description"]),
          license: null, // not in the search answer
          updatedAt: text(p["last_activity_at"]),
          metrics: {
            ...metric("stars", p["star_count"]),
            ...metric("forks", p["forks_count"]),
          },
          tags: strings(p["topics"]),
        })),
      };
    },
  };
}

function dockerLookup(query: string, size: number): Lookup {
  return {
    source: "docker_hub",
    query,
    endpoint:
      `https://hub.docker.com/v2/search/repositories/?query=` +
      `${encodeURIComponent(query)}&page_size=${size}`,
    parse(body) {
      const b = obj(body);
      return {
        total: typeof b["count"] === "number" ? b["count"] : null,
        hits: list(b["results"]).map((r) => {
          const name = required(r["repo_name"]);
          return {
            source: "docker_hub",
            kind: "container-image",
            name,
            url: name.includes("/")
              ? `https://hub.docker.com/r/${name}`
              : `https://hub.docker.com/_/${name}`,
            description: text(r["short_description"]),
            license: null,
            updatedAt: null, // the search answer has no date
            metrics: {
              ...metric("stars", r["star_count"]),
              ...metric("pulls", r["pull_count"]),
            },
            tags: [],
          };
        }),
      };
    },
  };
}

const HF_KINDS = [
  { path: "models", kind: "model", web: "" },
  { path: "datasets", kind: "dataset", web: "datasets/" },
  { path: "spaces", kind: "space", web: "spaces/" },
] as const;

function huggingFaceLookups(query: string, size: number): Lookup[] {
  return HF_KINDS.map(({ path, kind, web }) => ({
    source: "hugging_face",
    query,
    endpoint:
      `https://huggingface.co/api/${path}?search=${encodeURIComponent(query)}` +
      `&limit=${size}&sort=likes&direction=-1&full=true`,
    parse(body) {
      return {
        total: null,
        hits: list(body).map((m) => {
          const id = required(m["id"]);
          const tags = Array.isArray(m["tags"])
            ? m["tags"].filter((t): t is string => typeof t === "string")
            : [];
          return {
            source: "hugging_face",
            kind,
            name: id,
            url: `https://huggingface.co/${web}${id}`,
            description: text(m["description"]),
            license:
              tags.find((t) => t.startsWith("license:"))?.slice("license:".length) ??
              null,
            updatedAt: text(m["lastModified"]),
            metrics: {
              ...metric("likes", m["likes"]),
              ...metric("downloads", m["downloads"]),
            },
            tags: tags.slice(0, 10),
          };
        }),
      };
    },
  }));
}

function pypiLookup(query: string, pkg: string): Lookup {
  return {
    source: "pypi",
    query,
    endpoint: `https://pypi.org/pypi/${encodeURIComponent(pkg)}/json`,
    notFoundIsAnswer: true,
    parse(body) {
      const info = obj(obj(body)["info"]);
      const name = required(info["name"]);
      const uploads = list(obj(body)["urls"] ?? [])
        .map((u) => u["upload_time_iso_8601"])
        .filter((t): t is string => typeof t === "string")
        .sort();
      return {
        total: 1,
        hits: [
          {
            source: "pypi",
            kind: "package",
            name,
            url: text(info["package_url"]) ?? `https://pypi.org/project/${name}/`,
            description: text(info["summary"]),
            license: text(info["license_expression"], 80) ?? text(info["license"], 80),
            updatedAt: uploads.at(-1) ?? null,
            metrics: {}, // PyPI's API publishes no usable download counts
            tags: [],
          },
        ],
      };
    },
  };
}

/** How long the source asked us to wait, if it said. */
async function retryAfterMs(res: FetchResponseLike): Promise<number | null> {
  const header = res.headers?.get("retry-after");
  let seconds = header ? Number(header) : NaN;
  if (!Number.isFinite(seconds) && res.status === 429) {
    try {
      seconds = Number(obj(await res.json())["retryAfter"]);
    } catch {
      /* no body to read */
    }
  }
  return Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : null;
}

type Answer =
  | ({ status: "ok" } & Parsed)
  | { status: "not_found" }
  | { status: "unavailable"; error: string; rateLimited: boolean };

async function ask(
  lookup: Lookup,
  fetch: FetchLike,
  sleep: (ms: number) => Promise<void>,
  delays: readonly number[],
): Promise<Answer> {
  for (let attempt = 0; ; attempt++) {
    let error: string;
    let rateLimited = false;
    let wait: number | null = null;
    try {
      const res = await fetch(lookup.endpoint);
      if (res.ok) {
        const parsed = lookup.parse(
          await res.json(),
          (n) => res.headers?.get(n) ?? null,
        );
        return { status: "ok", ...parsed };
      }
      if (res.status === 404 && lookup.notFoundIsAnswer) return { status: "not_found" };
      rateLimited = res.status === 429;
      error = rateLimited ? `rate limited (HTTP 429)` : `answered HTTP ${res.status}`;
      if (!rateLimited && res.status < 500)
        return { status: "unavailable", error, rateLimited };
      wait = await retryAfterMs(res);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    if (attempt >= delays.length || (wait ?? 0) > MAX_RETRY_WAIT_MS)
      return { status: "unavailable", error, rateLimited };
    // A second extra, so we do not return a moment too early.
    await sleep(wait === null ? delays[attempt]! : wait + 1000);
  }
}

const canonical = (url: string) => url.trim().replace(/\/+$/, "").toLowerCase();

export async function runTechnicalDiscovery(
  queries: readonly (string | TechnicalQuery)[],
  fetch: FetchLike,
  opts: TechnicalOptions = {},
): Promise<TechnicalRun> {
  const sleep =
    opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const now = opts.now ?? (() => new Date());
  const size = opts.pageSize ?? TECHNICAL_PAGE_SIZE;
  const delays = opts.retryDelays ?? NPM_RETRY_DELAYS_MS;

  const asked = queries.map((q) => (typeof q === "string" ? { query: q } : q));
  const startedAt = now().toISOString();
  const found = new Map<string, TechnicalRecord>();
  const outcomes: TechnicalOutcome[] = [];
  /** Sources that stayed rate limited: asking again would only make it worse. */
  const blocked = new Set<TechnicalSourceKey>();

  const lookups = asked.flatMap((q) => [
    gitlabLookup(q.query, size),
    ...(q.pypiPackages ?? []).map((p) => pypiLookup(q.query, p)),
    dockerLookup(q.query, size),
    ...huggingFaceLookups(q.query, size),
  ]);

  for (const l of lookups) {
    const answer: Answer = blocked.has(l.source)
      ? {
          status: "unavailable",
          error: "not asked: this source was still rate limiting",
          rateLimited: true,
        }
      : await ask(l, fetch, sleep, delays);
    const base = { source: l.source, query: l.query, endpoint: l.endpoint };
    if (answer.status === "unavailable") {
      if (answer.rateLimited) blocked.add(l.source);
      outcomes.push({
        ...base,
        status: "unavailable",
        returned: null,
        totalReported: null,
        error: answer.error,
      });
      continue;
    }
    if (answer.status === "not_found") {
      outcomes.push({ ...base, status: "not_found", returned: 0, totalReported: 0 });
      continue;
    }
    const fetchedAt = now().toISOString();
    for (const hit of answer.hits) {
      const key = canonical(hit.url);
      const existing = found.get(key);
      if (!existing) found.set(key, { ...hit, fetchedAt, foundBy: [l.query] });
      else if (!existing.foundBy.includes(l.query)) existing.foundBy.push(l.query);
    }
    outcomes.push({
      ...base,
      status: "ok",
      returned: answer.hits.length,
      totalReported: answer.total,
    });
  }

  const records = [...found.values()];
  const sources = TECHNICAL_SOURCES.map((source): SourceReport => {
    const mine = outcomes.filter((o) => o.source === source);
    const failed = mine.filter((o) => o.status === "unavailable");
    const count = records.filter((r) => r.source === source).length;
    const status = !mine.length
      ? "not_run"
      : !failed.length
        ? "ok"
        : failed.length === mine.length
          ? "unavailable"
          : "partial";
    const lookupOnly =
      source === "pypi" ? "PyPI has no search API; only named packages. " : "";
    const why = [...new Set(failed.map((o) => o.error))].join("; ");
    return {
      source,
      status,
      lookups: mine.length,
      failedLookups: failed.length,
      records: status === "not_run" || status === "unavailable" ? null : count,
      note:
        lookupOnly +
        (status === "not_run"
          ? "No package names were given, so nothing was asked."
          : failed.length
            ? `${failed.length} of ${mine.length} lookups got no answer: ${why}`
            : "Every lookup was answered."),
    };
  });

  return { startedAt, queries: asked, sources, outcomes, records };
}
