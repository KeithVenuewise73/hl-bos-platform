import { describe, expect, it } from "vitest";

import {
  AiProviderError,
  budgetStatus,
  emptyState,
  maxPotentialCents,
  resolveUnsettled,
  runAi,
  budgetOf,
  usageToday,
  type AgencyState,
  type AiProvider,
  type AiRequest,
} from "./index.ts";

const NOW = new Date("2026-12-18T12:00:00Z");
// 100 cents per million input tokens, 500 per million output tokens.
const priced = (extra: Record<string, unknown> = {}): AgencyState => {
  const s = emptyState();
  s.settings = {
    ai: {
      enabled: true,
      inputCentsPerMTok: 100,
      outputCentsPerMTok: 500,
      maxOutputTokens: 1_000,
      dailyCalls: 1_000,
      dailyCostCents: 1_000_000,
      ...extra,
    },
  };
  return s;
};
const req: AiRequest = { agent: "research", purpose: "t", system: "s", prompt: "p" };
const ok = (text = "ok", inTok = 10, outTok = 10): AiProvider => ({
  name: "fake",
  complete: () => Promise.resolve({ text, inputTokens: inTok, outputTokens: outTok }),
});
const run = (
  s: AgencyState,
  p: AiProvider,
  parse: (t: string) => string = (t) => t,
  opts = {},
) => runAi(s, p, req, parse, () => "fallback", NOW, opts);
const spent = (s: AgencyState) => budgetStatus(s, NOW).spentCents;

describe("AI budget: billable rejected answers", () => {
  it("counts an answer the checks rejected, because the provider billed it", async () => {
    const s = priced();
    const out = await run(s, ok("bad", 1_000_000, 0), () => {
      throw new Error("claims check failed");
    });
    expect(out.by).toBe("fallback");
    expect(spent(s)).toBe(100); // 1,000,000 input tokens at 100 cents per million
    expect(usageToday(s, NOW)).toEqual({ calls: 1, costCents: 100 });
  });

  it("does not count template fallbacks that made no request", async () => {
    const s = emptyState(); // AI off
    await run(s, ok());
    expect(spent(s)).toBe(0);
    expect(usageToday(s, NOW).calls).toBe(0);
  });
});

describe("AI budget: reserve before the call, settle after", () => {
  it("holds the worst case before the provider is called", async () => {
    const s = priced();
    let heldDuringCall = 0;
    const p: AiProvider = {
      name: "fake",
      complete: () => {
        heldDuringCall = spent(s);
        return Promise.resolve({ text: "ok", inputTokens: 10, outputTokens: 10 });
      },
    };
    await run(s, p);
    expect(heldDuringCall).toBeCloseTo(maxPotentialCents(budgetOf(s), req), 6);
    expect(heldDuringCall).toBeGreaterThan(0);
    // After settling, the real (smaller) cost replaces the hold.
    expect(spent(s)).toBeCloseTo((10 * 100 + 10 * 500) / 1_000_000, 8);
    expect(s.aiUsage?.[0]?.status).toBe("settled");
  });

  it("refuses a request whose worst case would exceed the monthly limit, without calling the provider", async () => {
    const s = priced({ monthlyCostCents: 0.2 }); // the worst case for one request is 0.5 cents
    let called = 0;
    const p: AiProvider = {
      name: "fake",
      complete: () => {
        called++;
        return Promise.resolve({ text: "ok", inputTokens: 1, outputTokens: 1 });
      },
    };
    const out = await run(s, p);
    expect(called).toBe(0);
    expect(out.by).toBe("fallback");
    expect(out.reason).toMatch(/could exceed this month/);
  });

  it("records the larger real figure when the provider reports more than the estimate", async () => {
    const s = priced();
    await run(s, ok("ok", 5_000_000, 0)); // far above the 1-token estimate
    expect(spent(s)).toBe(500);
  });

  it("refuses to call the provider when the hold cannot be saved (stale version)", async () => {
    const s = priced();
    let called = 0;
    const p: AiProvider = {
      name: "fake",
      complete: () => {
        called++;
        return Promise.resolve({ text: "ok", inputTokens: 1, outputTokens: 1 });
      },
    };
    const out = await run(s, p, (t) => t, {
      persist: () => Promise.reject(new Error("saved by someone else")),
    });
    expect(called).toBe(0);
    expect(out.by).toBe("fallback");
    expect(spent(s)).toBe(0);
  });
});

describe("AI budget: simultaneous requests cannot overspend", () => {
  it("lets through only as many requests as the budget can cover in the worst case", async () => {
    const hold = maxPotentialCents(budgetOf(priced({ monthlyCostCents: 1 })), req);
    const limit = hold * 5.5; // room for five worst cases, not six
    const s = priced({ monthlyCostCents: limit });
    let called = 0;
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const p: AiProvider = {
      name: "fake",
      complete: async () => {
        called++;
        await gate; // every started request is still in flight
        return { text: "ok", inputTokens: 1, outputTokens: 1_000 };
      },
    };
    const all = Array.from({ length: 30 }, () => run(s, p));
    await Promise.resolve();
    await Promise.resolve();
    expect(called).toBe(5); // 25 were refused before any money could be spent
    expect(spent(s)).toBeLessThanOrEqual(limit);
    release();
    const outs = await Promise.all(all);
    expect(outs.filter((o) => o.by === "ai")).toHaveLength(5);
    expect(spent(s)).toBeLessThanOrEqual(limit);
  });
});

describe("AI budget: prompt size the prices cover", () => {
  it("refuses a prompt too long for the configured prices instead of guessing its cost", async () => {
    const s = priced();
    let called = 0;
    const p: AiProvider = {
      name: "fake",
      complete: () => {
        called++;
        return Promise.resolve({ text: "ok", inputTokens: 1, outputTokens: 1 });
      },
    };
    const out = await runAi(
      s,
      p,
      { ...req, prompt: "x".repeat(250_000) },
      (t) => t,
      () => "fallback",
      NOW,
    );
    expect(called).toBe(0);
    expect(out.reason).toMatch(/longer than the prompt size/);
  });
});

describe("AI budget: failed provider requests", () => {
  it("releases the hold when the provider confirms it did not process the request", async () => {
    const s = priced();
    const p: AiProvider = {
      name: "fake",
      complete: () => Promise.reject(new AiProviderError("bad key", false)),
    };
    const out = await run(s, p);
    expect(out.by).toBe("fallback");
    expect(spent(s)).toBe(0);
    expect(s.aiUsage?.[0]?.status).toBe("released");
  });

  it("records usage when the provider failed after billing", async () => {
    const s = priced();
    const p: AiProvider = {
      name: "fake",
      complete: () =>
        Promise.reject(
          new AiProviderError("cut off", { inputTokens: 1_000_000, outputTokens: 0 }),
        ),
    };
    await run(s, p);
    expect(spent(s)).toBe(100);
    expect(s.aiUsage?.[0]?.status).toBe("settled");
  });

  it("keeps the worst case counted when billing is unknown, until a person resolves it", async () => {
    const s = priced();
    const p: AiProvider = {
      name: "fake",
      complete: () => Promise.reject(new Error("socket hang up")),
    };
    await run(s, p);
    const held = spent(s);
    expect(held).toBeGreaterThan(0);
    expect(s.aiUsage?.[0]?.status).toBe("unsettled");
    resolveUnsettled(s, s.aiUsage![0]!.id!, 0.1);
    expect(spent(s)).toBe(0.1);
    expect(() => resolveUnsettled(s, "nope", 1)).toThrow(/No unsettled/);
  });
});
