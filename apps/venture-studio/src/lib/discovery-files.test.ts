import { describe, expect, it } from "vitest";
import { corpusOf, fileDate, pickBest, type CandidateFile } from "./discovery-files";

const f = (name: string, searchesDone: number, mtimeMs = 0): CandidateFile => ({
  name,
  origin: "x",
  searchesDone,
  mtimeMs,
});

describe("discovery file selection", () => {
  it("reads the date and corpus from the file name", () => {
    expect(fileDate("github-2026-11-28.json.gz")).toBe("2026-11-28");
    expect(fileDate("npm-2026-12-01.json")).toBe("2026-12-01");
    expect(fileDate("notes.json")).toBe("");
    expect(corpusOf("github-2026-11-28.json.gz")).toBe("github");
    expect(corpusOf("npm-2026-11-28.json")).toBe("npm");
    expect(corpusOf("github-2026-11-28.txt")).toBeNull();
    expect(corpusOf("other.json")).toBeNull();
  });

  it("never lets a partial new run hide an older complete one", () => {
    const best = pickBest([
      f("github-2026-11-28.json.gz", 301),
      f("github-2026-12-05.json", 40, 9e9),
    ]);
    expect(best?.name).toBe("github-2026-11-28.json.gz");
  });

  it("prefers the newer date when both are equally complete", () => {
    const best = pickBest([
      f("github-2026-11-28.json.gz", 301, 9e9),
      f("github-2026-12-05.json", 301, 1),
    ]);
    expect(best?.name).toBe("github-2026-12-05.json");
  });

  it("falls back to modified time, and returns null for nothing", () => {
    expect(
      pickBest([
        f("github-2026-11-28.json", 301, 1),
        f("github-2026-11-28.json.gz", 301, 2),
      ])?.name,
    ).toBe("github-2026-11-28.json.gz");
    expect(pickBest([])).toBeNull();
  });
});
