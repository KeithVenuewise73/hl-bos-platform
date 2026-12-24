import { describe, expect, it } from "vitest";
import {
  runTechnicalDiscovery,
  type FetchLike,
  type FetchResponseLike,
  type TechnicalOptions,
} from "./connectors.ts";

const res = (
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
): FetchResponseLike => ({
  ok: status >= 200 && status < 300,
  status,
  json: () => Promise.resolve(body),
  headers: { get: (n) => headers[n] ?? null },
});

/** What each API answers when it simply has nothing. */
const empty = (url: string) =>
  res(url.includes("hub.docker.com") ? { count: 0, results: [] } : []);

const gitlabProject = {
  path_with_namespace: "a/fleet",
  web_url: "https://gitlab.com/a/fleet",
  description: "",
  star_count: 3,
  forks_count: 1,
  last_activity_at: "2026-01-02T00:00:00Z",
  topics: ["fleet"],
};

const opts = (waits: number[] = []): TechnicalOptions => ({
  sleep: (ms) => {
    waits.push(ms);
    return Promise.resolve();
  },
  now: () => new Date("2026-12-23T12:00:00Z"),
});

const source = (run: Awaited<ReturnType<typeof runTechnicalDiscovery>>, k: string) =>
  run.sources.find((s) => s.source === k)!;

describe("technical discovery", () => {
  it("maps each source's answer to records with a URL and a fetched date", async () => {
    const fetch: FetchLike = (url) => {
      if (url.includes("gitlab.com"))
        return Promise.resolve(res([gitlabProject], 200, { "x-total": "7" }));
      if (url.includes("pypi.org"))
        return Promise.resolve(
          res({
            info: { name: "fleetlib", summary: "Fleet", license: "MIT" },
            urls: [{ upload_time_iso_8601: "2026-03-01T00:00:00Z" }],
          }),
        );
      if (url.includes("hub.docker.com"))
        return Promise.resolve(
          res({
            count: 2,
            results: [
              { repo_name: "traccar/traccar", pull_count: 10, star_count: 2 },
              { repo_name: "redis", short_description: "db" },
            ],
          }),
        );
      if (url.includes("/api/datasets"))
        return Promise.resolve(
          res([{ id: "u/d", likes: 4, tags: ["license:apache-2.0"] }]),
        );
      return Promise.resolve(res([]));
    };
    const run = await runTechnicalDiscovery(
      [{ query: "fleet", pypiPackages: ["fleetlib"] }],
      fetch,
      opts(),
    );
    expect(run.records.map((r) => r.url)).toEqual([
      "https://gitlab.com/a/fleet",
      "https://pypi.org/project/fleetlib/",
      "https://hub.docker.com/r/traccar/traccar",
      "https://hub.docker.com/_/redis",
      "https://huggingface.co/datasets/u/d",
    ]);
    expect(run.records.every((r) => r.fetchedAt === "2026-12-23T12:00:00.000Z")).toBe(
      true,
    );
    expect(run.records[0]).toMatchObject({
      description: null,
      metrics: { stars: 3, forks: 1 },
    });
    expect(run.records[1]!.updatedAt).toBe("2026-03-01T00:00:00Z");
    expect(run.records[4]!.license).toBe("apache-2.0");
    expect(run.outcomes[0]!.totalReported).toBe(7);
    expect(run.sources.every((s) => s.status === "ok")).toBe(true);
  });

  it("de-duplicates by URL and remembers every query that found a record", async () => {
    const fetch: FetchLike = (url) =>
      Promise.resolve(url.includes("gitlab") ? res([gitlabProject]) : empty(url));
    const run = await runTechnicalDiscovery(["one", "two"], fetch, opts());
    expect(run.records).toHaveLength(1);
    expect(run.records[0]!.foundBy).toEqual(["one", "two"]);
  });

  it("says PyPI was not asked when no package is named", async () => {
    const urls: string[] = [];
    const run = await runTechnicalDiscovery(
      ["fleet"],
      (url) => {
        urls.push(url);
        return Promise.resolve(empty(url));
      },
      opts(),
    );
    expect(urls.some((u) => u.includes("pypi"))).toBe(false);
    expect(source(run, "pypi")).toMatchObject({ status: "not_run", records: null });
    expect(source(run, "gitlab")).toMatchObject({ status: "ok", records: 0 });
  });

  it("treats a missing PyPI package as an answer, not an outage", async () => {
    const run = await runTechnicalDiscovery(
      [{ query: "q", pypiPackages: ["nope"] }],
      (url) => Promise.resolve(url.includes("pypi") ? res({}, 404) : empty(url)),
      opts(),
    );
    expect(run.outcomes.find((o) => o.source === "pypi")!.status).toBe("not_found");
    expect(source(run, "pypi")).toMatchObject({ status: "ok", records: 0 });
  });

  it("waits as long as the source asks, then succeeds", async () => {
    const waits: number[] = [];
    let limited = true;
    const run = await runTechnicalDiscovery(
      ["q"],
      (url) => {
        if (url.includes("/api/models") && limited) {
          limited = false;
          return Promise.resolve(res({ retryAfter: 46 }, 429));
        }
        return Promise.resolve(empty(url));
      },
      opts(waits),
    );
    expect(waits).toEqual([47_000]);
    expect(source(run, "hugging_face").status).toBe("ok");
  });

  it("records a persistently rate-limited source as unavailable and stops asking", async () => {
    let dockerCalls = 0;
    const run = await runTechnicalDiscovery(
      ["a", "b"],
      (url) => {
        if (!url.includes("docker")) return Promise.resolve(empty(url));
        dockerCalls++;
        return Promise.resolve(res(null, 429));
      },
      opts(),
    );
    expect(dockerCalls).toBe(4); // one try and three retries, none for query "b"
    expect(source(run, "docker_hub")).toMatchObject({
      status: "unavailable",
      records: null,
      failedLookups: 2,
    });
    expect(
      run.outcomes.filter((o) => o.source === "docker_hub").map((o) => o.returned),
    ).toEqual([null, null]);
  });

  it("does not wait out an unreasonably long rate limit", async () => {
    const waits: number[] = [];
    const run = await runTechnicalDiscovery(
      ["q"],
      (url) =>
        Promise.resolve(
          url.includes("gitlab")
            ? res(null, 429, { "retry-after": "3600" })
            : empty(url),
        ),
      opts(waits),
    );
    expect(waits).toEqual([]);
    expect(source(run, "gitlab").status).toBe("unavailable");
  });

  it("marks network errors, refusals and odd answers as unavailable", async () => {
    const run = await runTechnicalDiscovery(
      ["q"],
      (url) => {
        if (url.includes("gitlab")) return Promise.reject(new Error("ECONNRESET"));
        if (url.includes("docker")) return Promise.resolve(res(null, 403));
        if (url.includes("/api/models"))
          return Promise.resolve(res({ error: "surprise" }));
        return Promise.resolve(empty(url));
      },
      opts(),
    );
    expect(source(run, "gitlab").note).toContain("ECONNRESET");
    expect(source(run, "docker_hub").note).toContain("HTTP 403");
    expect(source(run, "hugging_face")).toMatchObject({
      status: "partial",
      failedLookups: 1,
    });
  });
});
