import { describe, expect, it } from "vitest";
import {
  canRunDiscovery,
  isSameOriginJson,
  parseSource,
  STALE_AFTER_MS,
  viewOfStatus,
} from "./discovery-guard";

describe("canRunDiscovery", () => {
  const ok = { authenticated: true, role: "platform_owner" as const, dev: true };
  it("allows only the platform owner in local mode", () => {
    expect(canRunDiscovery(ok).ok).toBe(true);
    expect(canRunDiscovery({ ...ok, dev: false }).ok).toBe(false); // production / hosted
    expect(canRunDiscovery({ ...ok, role: "executive" }).ok).toBe(false);
    expect(canRunDiscovery({ ...ok, role: "viewer" }).ok).toBe(false);
    expect(canRunDiscovery({ authenticated: false, role: null, dev: true }).ok).toBe(
      false,
    );
  });
});

describe("isSameOriginJson", () => {
  const good = {
    origin: "http://127.0.0.1:4500",
    host: "127.0.0.1:4500",
    contentType: "application/json",
  };
  it("accepts only the Studio's own page posting JSON", () => {
    expect(isSameOriginJson(good)).toBe(true);
    expect(isSameOriginJson({ ...good, origin: "https://evil.example" })).toBe(false);
    expect(isSameOriginJson({ ...good, origin: null })).toBe(false);
    expect(isSameOriginJson({ ...good, contentType: "text/plain" })).toBe(false);
    expect(isSameOriginJson({ ...good, contentType: null })).toBe(false);
    expect(isSameOriginJson({ ...good, origin: "not a url" })).toBe(false);
    expect(isSameOriginJson({ ...good, host: null })).toBe(false);
  });
});

describe("parseSource", () => {
  it("accepts exactly the two known sources", () => {
    expect(parseSource({ source: "github" })).toBe("github");
    expect(parseSource({ source: "npm" })).toBe("npm");
    expect(parseSource({ source: "rm -rf /" })).toBeNull();
    expect(parseSource({})).toBeNull();
    expect(parseSource(null)).toBeNull();
    expect(parseSource("npm")).toBeNull();
  });
});

describe("viewOfStatus", () => {
  const now = Date.parse("2026-11-29T12:00:00Z");
  const run = (updatedAt: string) => ({
    state: "running",
    source: "npm",
    done: 5,
    total: 111,
    pid: 42,
    startedAt: "2026-11-29T11:00:00Z",
    updatedAt,
  });
  it("is idle with no status", () => {
    expect(viewOfStatus(null, now, () => true)).toEqual({ state: "idle" });
    expect(viewOfStatus({ state: "weird" }, now, () => true)).toEqual({
      state: "idle",
    });
  });
  it("shows a live job as running", () => {
    expect(viewOfStatus(run("2026-11-29T11:59:30Z"), now, () => true).state).toBe(
      "running",
    );
  });
  it("calls a silent or dead job interrupted, never still running", () => {
    const old = new Date(now - STALE_AFTER_MS - 1000).toISOString();
    expect(viewOfStatus(run(old), now, () => true).state).toBe("failed");
    expect(viewOfStatus(run("2026-11-29T11:59:30Z"), now, () => false).state).toBe(
      "failed",
    );
  });
  it("treats a malformed status file as interrupted, never as a live job", () => {
    const v = viewOfStatus(
      { state: "running", done: 1, total: 2, pid: 42, startedAt: {}, updatedAt: {} },
      now,
      () => true,
    );
    expect(v.state).toBe("failed");
  });
  it("passes through finished and failed with the plain-English reason", () => {
    const f = viewOfStatus(
      {
        state: "failed",
        done: 0,
        total: 0,
        startedAt: "a",
        updatedAt: "b",
        error: "nope",
      },
      now,
      () => true,
    );
    expect(f).toMatchObject({ state: "failed", error: "nope" });
    expect(
      viewOfStatus(
        { state: "finished", done: 111, total: 111, startedAt: "a", updatedAt: "b" },
        now,
        () => true,
      ).state,
    ).toBe("finished");
  });
});
