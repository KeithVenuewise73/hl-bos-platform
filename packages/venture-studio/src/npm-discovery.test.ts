import { describe, expect, it } from "vitest";
import {
  fetchJsonWithRetry,
  keywordFor,
  normaliseRepoUrl,
  npmSearchPlan,
  runNpmDiscovery,
  triageNpm,
  type NpmPage,
  type NpmSearchFn,
} from "./npm-discovery";

const pkg = (
  name: string,
  o: Partial<NpmPage["packages"][number]> = {},
): NpmPage["packages"][number] => ({
  name,
  version: "1.0.0",
  description: null,
  keywords: [],
  license: "MIT",
  weeklyDownloads: 1,
  monthlyDownloads: 4,
  updated: null,
  repositoryUrl: null,
  npmUrl: `https://www.npmjs.com/package/${name}`,
  ...o,
});

describe("npm discovery", () => {
  it("turns topic qualifiers into keywords and skips anything else", () => {
    expect(keywordFor("topic:invoicing")).toBe("invoicing");
    expect(keywordFor('"alternative to" in:readme')).toBeNull();
    expect(npmSearchPlan().length).toBeGreaterThan(100);
  });
  it("normalises repository links so they can be matched to GitHub", () => {
    expect(normaliseRepoUrl("git+https://github.com/Foo/Bar.git")).toBe(
      "https://github.com/foo/bar",
    );
    expect(normaliseRepoUrl("git@github.com:Foo/Bar.git")).toBe(
      "https://github.com/foo/bar",
    );
    expect(normaliseRepoUrl("https://gitlab.com/a/b")).toBeNull();
    expect(normaliseRepoUrl(null)).toBeNull();
  });
  it("dedupes by package name, records every finder, and records failures", async () => {
    const search: NpmSearchFn = (text) =>
      text === "keywords:bad"
        ? Promise.reject(new Error("HTTP 500"))
        : Promise.resolve({ total: 1, packages: [pkg("shared")] });
    const run = await runNpmDiscovery(
      [
        { categoryKey: "a", keyword: "a" },
        { categoryKey: "b", keyword: "b" },
        { categoryKey: "c", keyword: "bad" },
      ],
      search,
    );
    expect(run.packages).toHaveLength(1);
    expect(run.packages[0]!.foundBy.map((f) => f.categoryKey)).toEqual(["a", "b"]);
    expect(run.queries[2]).toMatchObject({ status: "failed", error: "HTTP 500" });
  });
  it("does not place a package in an area just because a loose search keyword found it", () => {
    const t = triageNpm([
      {
        ...pkg("@testing-library/dom", {
          weeklyDownloads: 9e7,
          description: "Simple and complete DOM testing utilities",
          keywords: ["testing", "integration"],
        }),
        foundBy: [{ categoryKey: "integration-ipaas", keyword: "integration" }],
      },
    ]);
    expect(t.areas["transformation"]!.count).toBe(0);
    expect(t.areas["outside-core"]!.count).toBe(1);
  });
  it("ranks each area by weekly downloads", () => {
    const mk = (name: string, w: number, desc: string, cat: string) => ({
      ...pkg(name, { weeklyDownloads: w, description: desc }),
      foundBy: [{ categoryKey: cat, keyword: cat }],
    });
    const t = triageNpm([
      mk("small-wms", 10, "warehouse inventory management", "inventory-management"),
      mk("big-wms", 5000, "warehouse inventory management", "inventory-management"),
      mk("other", 99999, "a thing", "api"),
    ]);
    expect(t.areas["logistics"]!.top.map((p) => p.name)).toEqual([
      "big-wms",
      "small-wms",
    ]);
    expect(t.areas["outside-core"]!.top.map((p) => p.name)).toEqual(["other"]);
  });
});

describe("fetchJsonWithRetry", () => {
  const ok = (body: unknown) => ({
    ok: true,
    status: 200,
    json: () => Promise.resolve(body),
  });
  const bad = (status: number) => ({
    ok: false,
    status,
    json: () => Promise.resolve(null),
  });
  const sequence = (...rs: ReturnType<typeof ok | typeof bad>[]) => {
    let i = 0;
    return () => Promise.resolve(rs[Math.min(i++, rs.length - 1)]!);
  };

  it("slows down and retries on 429, then succeeds", async () => {
    const waits: number[] = [];
    const out = await fetchJsonWithRetry(
      sequence(bad(429), bad(429), ok({ a: 1 })),
      (ms) => {
        waits.push(ms);
        return Promise.resolve();
      },
    );
    expect(out).toEqual({ a: 1 });
    expect(waits).toEqual([5_000, 15_000]);
  });

  it("gives up after the last retry and says so, never pretending", async () => {
    await expect(
      fetchJsonWithRetry(sequence(bad(429)), () => Promise.resolve()),
    ).rejects.toThrow("npm answered HTTP 429");
  });

  it("can speak for another service and retry other statuses", async () => {
    const waits: number[] = [];
    const out = await fetchJsonWithRetry(
      sequence(bad(403), ok({ b: 2 })),
      (ms) => {
        waits.push(ms);
        return Promise.resolve();
      },
      { label: "GitHub", retryOn: (st) => st === 403 || st === 429 },
    );
    expect(out).toEqual({ b: 2 });
    expect(waits).toEqual([5_000]);
    await expect(
      fetchJsonWithRetry(sequence(bad(401)), () => Promise.resolve(), {
        label: "GitHub",
      }),
    ).rejects.toThrow("GitHub answered HTTP 401");
  });

  it("does not retry a real error like 404", async () => {
    const waits: number[] = [];
    await expect(
      fetchJsonWithRetry(sequence(bad(404)), (ms) => {
        waits.push(ms);
        return Promise.resolve();
      }),
    ).rejects.toThrow("HTTP 404");
    expect(waits).toEqual([]);
  });
});
