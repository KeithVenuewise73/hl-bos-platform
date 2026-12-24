import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { parseActivityLog } from "./activity.ts";

const line = (at: string, kind = "decision") =>
  JSON.stringify({ at, by: "claude", kind, summary: "s", evidence: "e" });

describe("activity log", () => {
  it("reads the repository's log", () => {
    const file = new URL(
      "../../../docs/ai-collaboration/activity-log.jsonl",
      import.meta.url,
    );
    expect(parseActivityLog(readFileSync(file, "utf8")).length).toBeGreaterThan(0);
  });

  it("refuses an incomplete or backdated entry", () => {
    expect(() => parseActivityLog(line("2026-12-24T01:00:00Z", "other"))).toThrow(
      "incomplete",
    );
    expect(() =>
      parseActivityLog(
        `${line("2026-12-24T02:00:00Z")}\n${line("2026-12-24T01:00:00Z")}`,
      ),
    ).toThrow("out of order");
  });
});
