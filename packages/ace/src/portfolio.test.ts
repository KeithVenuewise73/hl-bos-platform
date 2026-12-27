import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { check, filters, PRODUCT_GATES, render, unsettled } from "./portfolio.ts";
import type { Gate, Project } from "./portfolio.ts";
import { publishPage } from "./publish.ts";

const box = { repo: "k/private", issues: [], activity: [] };
const passed: Gate[] = PRODUCT_GATES.map((kind) => ({
  kind,
  requirement: "required",
  state: "passed",
  evidence: "https://example.test/e",
}));
const product = (more: Partial<Project> = {}): Project => ({
  name: "P",
  kind: "product",
  tasks: [],
  ...more,
});

describe("the dashboard", () => {
  it("says what is not recorded instead of filling it in", () => {
    const page = render({ projects: [product()] }, box, new Date(0));
    expect(page).toContain("Actual revenue: not recorded");
    expect(page).toContain("0 of 13 gates settled");
  });

  it.each([
    [
      "verified by its own author",
      product({
        tasks: [
          {
            title: "t",
            state: "verified",
            assignee: "a",
            reviewer: "a",
            evidence: "u",
          },
        ],
      }),
    ],
    [
      "a gate passed without evidence",
      product({ gates: [{ kind: "qa", requirement: "required", state: "passed" }] }),
    ],
    [
      "revenue without a source",
      product({ revenue: { customers: 1, amountCents: 100, source: "" } }),
    ],
  ])("refuses %s", (_, project) => {
    expect(() => check({ projects: [project] })).toThrow("not usable");
  });

  it.each([
    ["no requirement", { kind: "qa", state: "open" }],
    [
      "a misspelled requirement",
      { kind: "qa", requirement: "requried", state: "open" },
    ],
    ["no state", { kind: "qa", requirement: "required" }],
  ])("refuses a gate with %s", (_, gate) => {
    const project = product({ gates: [gate as unknown as Gate] });
    expect(() => check({ projects: [project] })).toThrow("not usable");
  });

  it("refuses verification with no author recorded", () => {
    const project = product({
      tasks: [{ title: "t", state: "verified", reviewer: "a", evidence: "u" }],
    });
    expect(() => check({ projects: [project] })).toThrow("not usable");
  });

  it.each([
    ["no amount", { customers: 1, source: "s" }],
    ["a text amount", { customers: 1, amountCents: "100", source: "s" }],
    ["a negative count", { customers: -1, amountCents: 100, source: "s" }],
  ])("refuses revenue with %s", (_, revenue) => {
    const project = product({ revenue: revenue as unknown as Project["revenue"] & {} });
    expect(() => check({ projects: [project] })).toThrow("not usable");
  });

  it("refuses an unknown project kind", () => {
    const project = product({ kind: "produt" as Project["kind"] });
    expect(() => check({ projects: [project] })).toThrow("not usable");
  });

  it("calls a product ready only when every gate is answered", () => {
    const done = product({ engineeringComplete: "u", gates: passed });
    expect(filters([done])["Ready to launch"]).toEqual(["P"]);
    const short = product({ engineeringComplete: "u", gates: passed.slice(1) });
    expect(unsettled(short)).toEqual(["qa"]);
    expect(filters([short])["Ready to launch"]).toEqual([]);
    expect(filters([short])["Completed, not market ready"]).toEqual(["P"]);
    expect(filters([product({ live: "u" })])["Live, no revenue recorded"]).toEqual([
      "P",
    ]);
  });

  it("publishes a changed page once, against real git", () => {
    const root = mkdtempSync(path.join(tmpdir(), "page-test-"));
    const git = (...a: string[]) => spawnSync("git", a, { encoding: "utf8" });
    for (const who of ["AUTHOR", "COMMITTER"]) {
      process.env[`GIT_${who}_NAME`] = "Test";
      process.env[`GIT_${who}_EMAIL`] = "test@example.test";
    }
    const origin = path.join(root, "o.git");
    const seed = path.join(root, "seed");
    git("init", "--quiet", "--bare", origin);
    git("clone", "--quiet", origin, seed);
    writeFileSync(path.join(seed, "data.json"), "one");
    git("-C", seed, "add", ".");
    git("-C", seed, "commit", "--quiet", "-m", "seed");
    git("-C", seed, "push", "--quiet", "origin", "HEAD");
    const run = (stamp: string) =>
      publishPage(
        origin,
        "data.json",
        "PAGE.md",
        (d) => `Content as of ${stamp}\n${d}\n`,
      );
    expect(run("1")).toBe("published");
    expect(run("2")).toBe("unchanged");
    expect(git("-C", origin, "show", "HEAD:PAGE.md").stdout).toBe(
      "Content as of 1\none\n",
    );
    rmSync(root, { recursive: true, force: true });
  });
});
