import { describe, expect, it } from "vitest";
import { effectiveVerification, importedVerification } from "./verification.ts";

describe("imported verification", () => {
  it("never stores an import as verified", () => {
    expect(importedVerification("verified")).toBe("unverified");
  });
  it("keeps the values that only restrict", () => {
    for (const s of ["unverified", "expired", "fraudulent"] as const)
      expect(importedVerification(s)).toBe(s);
  });
});

describe("existing rows", () => {
  it("does not trust a source's own 'verified' until the owner confirms", () => {
    expect(effectiveVerification("verified", true, false)).toBe("unverified");
    expect(effectiveVerification("verified", true, true)).toBe("verified");
  });
  it("trusts 'verified' the source never claimed, which only the owner could set", () => {
    expect(effectiveVerification("verified", false, false)).toBe("verified");
  });
  it("never upgrades a row", () => {
    for (const s of ["unverified", "expired", "fraudulent"])
      expect(effectiveVerification(s, true, true)).toBe(s);
  });
});
