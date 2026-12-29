import { describe, expect, it } from "vitest";

import { outOfDate, readPortfolio, type GitHubGet } from "./portfolio-view.ts";
import type { PortfolioTask } from "./portfolio.ts";

const pull = (n: number) => `https://github.com/k/code/pull/${n}`;
const task = (more: Partial<PortfolioTask>): PortfolioTask => ({
  title: "T",
  state: "in_review",
  ...more,
});

const github = (over: { private?: boolean; tasks?: PortfolioTask[] } = {}) => {
  const json = JSON.stringify({
    projects: [{ name: "Caf\u00e9", kind: "internal", tasks: over.tasks ?? [] }],
  });
  const answer = (path: string): unknown => {
    if (path === "/repos/k/box") return { private: over.private ?? true };
    if (path.endsWith("/contents/portfolio.json"))
      return { content: Buffer.from(json).toString("base64") };
    if (path.includes("/issues?"))
      return [
        { number: 3, title: "Waiting" },
        { number: 4, title: "A pull request", pull_request: {} },
      ];
    if (path === "/repos/k/code/pulls/1") return { merged_at: "2026-01-02T03:04:05Z" };
    if (path === "/repos/k/code/pulls/2") return { merged_at: null };
    if (path.includes("/commits?"))
      return [{ commit: { committer: { date: "2026-01-03T00:00:00Z" } } }];
    throw new Error("404");
  };
  return ((path) => new Promise((resolve) => resolve(answer(path)))) as GitHubGet;
};
const read = (get: GitHubGet) => readPortfolio(get, "k/box", new Date(0));

describe("the console's portfolio", () => {
  it("reads the record, what waits on the owner and both timestamps", async () => {
    const view = await read(github());
    expect(view.data.projects[0]!.name).toBe("Caf\u00e9");
    expect(view.needsOwner).toEqual([{ number: 3, title: "Waiting" }]);
    expect(view.recordChangedAt).toBe("2026-01-03T00:00:00Z");
    expect(view.readAt).toBe("1970-01-01T00:00:00.000Z");
  });

  it("refuses a public repository", async () => {
    await expect(read(github({ private: false }))).rejects.toThrow("not a private");
  });

  it("flags a merged pull request without promoting the task", async () => {
    const tasks = [1, 2, 9].map((n) => task({ evidence: pull(n) }));
    const view = await read(github({ tasks }));
    expect(view.unchecked).toBe(1);
    expect(tasks.map((t) => outOfDate(t, view.merged))).toEqual([
      expect.stringContaining("#1 merged on 2026-01-02"),
      undefined,
      undefined,
    ]);
    expect(view.data.projects[0]!.tasks[0]!.state).toBe("in_review");
  });

  it("says nothing about a verified task", () => {
    const done = task({ state: "verified", evidence: pull(1) });
    expect(outOfDate(done, { [pull(1)]: "2026-01-02" })).toBeUndefined();
  });
});
