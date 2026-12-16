import { describe, expect, it } from "vitest";
import {
  hashPassword,
  verifyPassword,
  passwordProblem,
  throttled,
  noteFailure,
  clearFailures,
  sha256,
} from "./auth.ts";
import { allow } from "./ratelimit.ts";
import { compText } from "@hl-bos/prc-core";

describe("passwords", () => {
  it("hashes with a random salt and verifies only the right password", async () => {
    const a = await hashPassword("correct horse battery 1"),
      b = await hashPassword("correct horse battery 1");
    expect(a).not.toBe(b);
    expect(await verifyPassword("correct horse battery 1", a)).toBe(true);
    expect(await verifyPassword("correct horse battery 2", a)).toBe(false);
    expect(await verifyPassword("anything", null)).toBe(false);
    expect(a).not.toContain("correct horse");
  });
  it("enforces a minimum length", () => {
    expect(passwordProblem("short")).not.toBeNull();
    expect(passwordProblem("a".repeat(12))).toBeNull();
  });
});
describe("login throttle", () => {
  it("locks after 5 failures for 15 minutes, then recovers", () => {
    const k = "t@x|ip",
      t0 = 1_000_000;
    clearFailures(k);
    for (let i = 0; i < 5; i++) {
      expect(throttled(k, t0)).toBe(false);
      noteFailure(k, t0);
    }
    expect(throttled(k, t0 + 1000)).toBe(true);
    expect(throttled(k, t0 + 16 * 60_000)).toBe(false);
  });
});
describe("api rate limit", () => {
  it("allows up to the limit per window", () => {
    const k = "k" + Math.random();
    let ok = 0;
    for (let i = 0; i < 5; i++) if (allow(k, 3, 60_000, 1000)) ok++;
    expect(ok).toBe(3);
    expect(allow(k, 3, 60_000, 70_000)).toBe(true);
  });
});
describe("tokens", () => {
  it("sha256 is stable hex", () => {
    expect(sha256("a")).toHaveLength(64);
    expect(compText(1, 2, "hourly")).toContain("/hour");
  });
});
