import { describe, expect, it } from "vitest";
import { DISCOVERY_SOURCES, sourceByKey } from "./sources";

describe("discovery sources", () => {
  it("has unique keys", () => {
    const keys = DISCOVERY_SOURCES.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("calls exactly GitHub and npm connected, because only those have a runner", () => {
    const connected = DISCOVERY_SOURCES.filter((s) => s.status === "connected")
      .map((s) => s.key)
      .sort();
    expect(connected).toEqual(["github", "npm"]);
  });

  it("never calls a restricted or sign-in source connected", () => {
    for (const s of DISCOVERY_SOURCES.filter((x) => x.tier !== "public")) {
      expect(s.status).toBe("not_connected");
    }
  });

  it("finds a source by key", () => {
    expect(sourceByKey("npm")?.status).toBe("connected");
    expect(sourceByKey("nope")).toBeUndefined();
  });
});
