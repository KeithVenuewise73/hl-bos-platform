import { describe, expect, it } from "vitest";
import { buildCsp } from "./csp";

describe("buildCsp", () => {
  const scriptSrc = (csp: string) =>
    csp.split("; ").find((d) => d.startsWith("script-src")) ?? "";

  it("carries the per-request nonce and never allows inline scripts", () => {
    const s = scriptSrc(buildCsp("abc123", false));
    expect(s).toContain("'nonce-abc123'");
    expect(s).toContain("'strict-dynamic'");
    expect(s).not.toContain("'unsafe-inline'");
  });

  it("allows eval only in development, never in production", () => {
    expect(scriptSrc(buildCsp("n", true))).toContain("'unsafe-eval'");
    expect(scriptSrc(buildCsp("n", false))).not.toContain("'unsafe-eval'");
  });

  it("keeps the other protections: no framing, same-origin forms, supabase only", () => {
    const csp = buildCsp("n", false);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("connect-src 'self' https://*.supabase.co");
    expect(csp).toContain("default-src 'self'");
  });
});
