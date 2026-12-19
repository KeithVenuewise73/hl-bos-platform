import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { profileDiscovery } from "./index.ts";

const rec = (name: string, extra: Record<string, unknown> = {}, dot?: string) => ({
  source: "FICTIONAL_export",
  discoveredAt: "2026-12-01",
  pipeline: "hscs_consulting",
  verification: "inferred",
  company: {
    legalName: name,
    website: `${name.replace(/\W/g, "").toLowerCase()}.example`,
    region: "NY",
    ...(dot ? { identifiers: [{ kind: "dot_number", value: dot }] } : {}),
  },
  facts: [
    { area: "fleet", statement: "about 20 trucks", sourceUrl: "https://x.example/a" },
  ],
  ...extra,
});
const json = (r: unknown[]) =>
  JSON.stringify({ schema: "hlg-discovery-v1", records: r });

describe("discovery export profile (read-only)", () => {
  it("counts, finds duplicates by DOT and name, and flags fields that would not be imported", () => {
    const p = profileDiscovery(
      json([
        rec("Alpha Freight LLC", { assessmentHistory: [{ score: 3 }] }, "9000001"),
        rec("ALPHA FREIGHT", {}, "9000001"),
        rec("Beta Haul Inc"),
        { bogus: true },
      ]),
      "json",
      "2026-12-19",
    );
    expect(p.rawRecords).toBe(4);
    expect(p.valid).toBe(3);
    expect(p.rejected).toBe(1);
    expect(p.duplicateRecords).toBe(1);
    expect(p.uniqueCompanies).toBe(2);
    expect(p.unreadFields).toContain("assessmentHistory");
    expect(p.assessmentHistoryPresent).toBe(true);
    expect(p.caveats.join(" ")).toMatch(/NOT imported/);
  });
  it("says a 1,011-record file must be split, because one import takes at most 1,000", () => {
    const many = Array.from({ length: 1011 }, (_, i) =>
      rec(`Fictional Carrier ${i} LLC`, {}, String(9100000 + i)),
    );
    const p = profileDiscovery(json(many), "json", "2026-12-19");
    expect(p.rawRecords).toBe(1011);
    expect(p.needsBatching).toBe(true);
    expect(p.batchesNeeded).toBe(2);
    expect(p.duplicateRecords).toBe(0);
  });
  it("profiles the shipped sample without inventing anything", () => {
    const t = readFileSync(
      new URL("../../../docs/agency-os/samples/discovery-sample.json", import.meta.url),
      "utf8",
    );
    const p = profileDiscovery(t, "json", "2026-12-19");
    expect(p.valid + p.rejected).toBe(p.rawRecords);
    expect(p.bySource["SAMPLE_not_real"]).toBe(p.valid);
  });
});
