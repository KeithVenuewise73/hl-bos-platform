import { describe, expect, it } from "vitest";
import { notAProduct, triage } from "./triage";
import type { FoundOpportunity } from "./discovery-runner";

const repo = (
  o: Partial<FoundOpportunity> & { fullName: string },
): FoundOpportunity => ({
  repositoryUrl: `https://github.com/${o.fullName}`,
  description: null,
  stars: 100,
  forks: 10,
  openIssues: 5,
  archived: false,
  language: "TypeScript",
  license: "MIT",
  pushedAt: "2026-10-01T00:00:00Z",
  topics: [],
  foundBy: [{ queryId: "x::POPULAR", categoryKey: "x", pattern: "POPULAR" }],
  ...o,
});

describe("notAProduct", () => {
  it("flags reading lists and courses", () => {
    expect(
      notAProduct(
        repo({
          fullName: "a/awesome-selfhosted",
          description: "A list of free software",
        }),
      ).length,
    ).toBeGreaterThan(0);
    expect(
      notAProduct(
        repo({
          fullName: "a/b",
          description: "Freely available programming books",
          topics: ["free books"],
        }),
      ).length,
    ).toBeGreaterThan(0);
  });
  it("does not flag machine-learning software or golf software", () => {
    expect(
      notAProduct(
        repo({
          fullName: "a/ml",
          description: "Machine learning library for golf course booking",
        }),
      ),
    ).toEqual([]);
  });
});

describe("triage", () => {
  const corpus = [
    repo({ fullName: "a/awesome-list", description: "curated list of tools" }),
    repo({
      fullName: "o/warehouse-app",
      description: "Warehouse inventory and fleet logistics management",
      stars: 500,
      foundBy: [
        { queryId: "inventory::POPULAR", categoryKey: "inventory", pattern: "POPULAR" },
      ],
    }),
    repo({ fullName: "o/photo-tool", description: "Edit photos", stars: 9000 }),
  ];
  const t = triage(corpus, "2026-11-28");
  it("flags but counts non-products, and never scores them", () => {
    expect(t.total).toBe(3);
    expect(t.flaggedNotProduct).toBe(1);
    expect(t.considered).toBe(2);
  });
  it("puts a warehouse product in logistics, ranked by suitability", () => {
    expect(t.areas["logistics"]!.top.map((r) => r.fullName)).toEqual([
      "o/warehouse-app",
    ]);
    expect(t.areas["logistics"]!.rankedBy).toBe("suitability");
  });
  it("puts everything else outside core, ranked by popularity", () => {
    expect(t.areas["outside-core"]!.top.map((r) => r.fullName)).toEqual([
      "o/photo-tool",
    ]);
    expect(t.areas["outside-core"]!.rankedBy).toBe("popularity");
  });
});
