import { describe, expect, it } from "vitest";
import { TECHNICAL_SOURCES } from "./connectors.ts";
import { DISCOVERY_SOURCES, sourceByKey } from "./sources.ts";

describe("discovery sources", () => {
  it("has unique keys", () => {
    const keys = DISCOVERY_SOURCES.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("calls connected only what has a working connector", () => {
    const connected = DISCOVERY_SOURCES.filter((s) => s.status === "connected")
      .map((s) => s.key)
      .sort();
    expect(connected).toEqual(["github", "npm", ...TECHNICAL_SOURCES].sort());
  });

  it("never calls a restricted or sign-in source connected", () => {
    for (const s of DISCOVERY_SOURCES.filter((x) => x.tier !== "public")) {
      expect(s.status).not.toBe("connected");
    }
  });

  it("lists the commercial sites as evidence-file only", () => {
    for (const key of [
      "software_advice",
      "capterra",
      "getapp",
      "g2",
      "trustradius",
      "alternativeto",
      "apple_app_store",
      "google_play",
      "appsumo",
      "acquire",
      "flippa",
    ]) {
      const s = sourceByKey(key)!;
      expect(s.status).not.toBe("connected");
      expect(s.posture).toContain(".hlbos/commercial/");
    }
  });

  it("says PyPI is lookup only", () => {
    expect(sourceByKey("pypi")!.posture).toContain("no search API");
  });

  it("finds a source by key", () => {
    expect(sourceByKey("npm")?.status).toBe("connected");
    expect(sourceByKey("nope")).toBeUndefined();
  });
});
