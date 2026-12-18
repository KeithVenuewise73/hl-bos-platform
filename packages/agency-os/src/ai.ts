import type { AgencyState, AiBudget, AiUsage } from "./types.ts";

/** AI stays OFF until a person turns it on and sets the price per million tokens, so cost can always be tracked. */
export const DEFAULT_AI_BUDGET: AiBudget = {
  enabled: false,
  dailyCalls: 40,
  dailyCostCents: 200,
  monthlyCostCents: 5_000,
  alertAtPercent: 80,
  maxOutputTokens: 900,
  model: "claude-haiku-5-5",
  inputCentsPerMTok: 0,
  outputCentsPerMTok: 0,
};

/**
 * The most the monthly AI limit may ever be, in cents ($50). Set by the owner on 2026-12-18. Raising it is a code change
 * that goes through a pull request, which is the owner's approval step: a setting cannot quietly lift it.
 */
export const APPROVED_MONTHLY_CEILING_CENTS = 5_000;

export interface AiRequest {
  /** The AI employee making the request, for cost attribution. */
  agent?: string;
  purpose: string;
  system: string;
  prompt: string;
}
export interface AiResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
}
export interface AiProvider {
  readonly name: string;
  complete(
    req: AiRequest,
    o: { model: string; maxOutputTokens: number },
  ): Promise<AiResult>;
}

export const budgetOf = (s: AgencyState): AiBudget => {
  const b = { ...DEFAULT_AI_BUDGET, ...(s.settings?.ai ?? {}) };
  b.monthlyCostCents = Math.min(b.monthlyCostCents, APPROVED_MONTHLY_CEILING_CENTS);
  return b;
};

const sameMonth = (a: string, now: Date) =>
  a.slice(0, 7) === now.toISOString().slice(0, 7);

export const usageMonth = (s: AgencyState, now: Date) =>
  (s.aiUsage ?? []).filter((x) => sameMonth(x.at, now) && !x.fellBack);

/** This month's AI spend by employee, largest first. Spend with no employee named is "unassigned". */
export function costByAgent(
  s: AgencyState,
  now: Date,
): { agent: string; calls: number; costCents: number }[] {
  const m = new Map<string, { calls: number; costCents: number }>();
  for (const u of usageMonth(s, now)) {
    const k = u.agent ?? "unassigned";
    const e = m.get(k) ?? { calls: 0, costCents: 0 };
    e.calls++;
    e.costCents += u.costCents;
    m.set(k, e);
  }
  return [...m]
    .map(([agent, v]) => ({ agent, ...v }))
    .sort((a, b) => b.costCents - a.costCents);
}

export interface BudgetStatus {
  spentCents: number;
  limitCents: number;
  percent: number;
  level: "ok" | "warning" | "limit";
}

/** Month-to-date spend against the monthly limit. "warning" at the alert percent, "limit" at 100%: AI then stops. */
export function budgetStatus(s: AgencyState, now: Date): BudgetStatus {
  const b = budgetOf(s);
  const spentCents = usageMonth(s, now).reduce((a, x) => a + x.costCents, 0);
  const percent =
    b.monthlyCostCents > 0 ? (spentCents / b.monthlyCostCents) * 100 : 100;
  return {
    spentCents,
    limitCents: b.monthlyCostCents,
    percent,
    level: percent >= 100 ? "limit" : percent >= b.alertAtPercent ? "warning" : "ok",
  };
}

const sameDay = (a: string, now: Date) =>
  a.slice(0, 10) === now.toISOString().slice(0, 10);

export function usageToday(
  s: AgencyState,
  now: Date,
): { calls: number; costCents: number } {
  const u = (s.aiUsage ?? []).filter((x) => sameDay(x.at, now) && !x.fellBack);
  return { calls: u.length, costCents: u.reduce((a, x) => a + x.costCents, 0) };
}

export const costCents = (b: AiBudget, inTok: number, outTok: number) =>
  (inTok * b.inputCentsPerMTok + outTok * b.outputCentsPerMTok) / 1_000_000;

export interface AiOutcome<T> {
  value: T;
  /** "ai" when the provider answered, otherwise the reason the fallback was used. */
  by: "ai" | "fallback";
  reason?: string;
}

function noteFallback(
  s: AgencyState,
  req: AiRequest,
  b: AiBudget,
  now: Date,
  why: string,
) {
  (s.aiUsage ??= []).push({
    at: now.toISOString(),
    purpose: req.purpose,
    ...(req.agent ? { agent: req.agent } : {}),
    provider: "none",
    model: b.model,
    inputTokens: 0,
    outputTokens: 0,
    costCents: 0,
    fellBack: why,
  });
}

/**
 * Run one AI request under the daily limits, and record its tokens and cost. When AI is off, unpriced, over a limit, not
 * configured, fails, or returns something `parse` rejects, the fallback answers instead and the reason is recorded.
 * The AI never gets the last word: `parse` must validate its output against the recorded facts and the catalog.
 */
export async function runAi<T>(
  s: AgencyState,
  provider: AiProvider | undefined,
  req: AiRequest,
  parse: (text: string) => T,
  fallback: () => T,
  now: Date,
): Promise<AiOutcome<T>> {
  const b = budgetOf(s);
  const fb = (why: string): AiOutcome<T> => {
    noteFallback(s, req, b, now, why);
    return { value: fallback(), by: "fallback", reason: why };
  };
  if (!b.enabled) return fb("AI is switched off");
  if (!provider) return fb("no AI key is configured");
  if (b.inputCentsPerMTok <= 0 || b.outputCentsPerMTok <= 0)
    return fb("the AI price per million tokens is not set, so cost cannot be tracked");
  const u = usageToday(s, now);
  if (u.calls >= b.dailyCalls) return fb("today's AI call limit is reached");
  if (u.costCents >= b.dailyCostCents) return fb("today's AI cost limit is reached");
  if (budgetStatus(s, now).level === "limit")
    return fb(
      "this month's AI spending limit is reached; raising it needs the owner's approval",
    );
  let res: AiResult;
  try {
    res = await provider.complete(req, {
      model: b.model,
      maxOutputTokens: b.maxOutputTokens,
    });
  } catch (e) {
    return fb(
      `the AI request failed (${e instanceof Error ? e.message.slice(0, 120) : "unknown"})`,
    );
  }
  const usage: AiUsage = {
    at: now.toISOString(),
    purpose: req.purpose,
    ...(req.agent ? { agent: req.agent } : {}),
    provider: provider.name,
    model: b.model,
    inputTokens: res.inputTokens,
    outputTokens: res.outputTokens,
    costCents: costCents(b, res.inputTokens, res.outputTokens),
  };
  (s.aiUsage ??= []).push(usage);
  try {
    return { value: parse(res.text), by: "ai" };
  } catch (e) {
    usage.fellBack = `the AI answer was rejected (${e instanceof Error ? e.message.slice(0, 120) : "invalid"})`;
    return { value: fallback(), by: "fallback", reason: usage.fellBack };
  }
}

/** Anthropic Messages API client. The key is held by the caller (server side) and never logged or put in an error. */
export class AnthropicProvider implements AiProvider {
  readonly name = "anthropic";
  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async complete(
    req: AiRequest,
    o: { model: string; maxOutputTokens: number },
  ): Promise<AiResult> {
    const res = await this.fetchFn("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: o.model,
        max_tokens: o.maxOutputTokens,
        system: req.system,
        messages: [{ role: "user", content: req.prompt }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic answered ${res.status}`);
    const j = (await res.json()) as {
      content?: { type: string; text?: string }[];
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    const text = (j.content ?? [])
      .filter((c) => c.type === "text")
      .map((c) => c.text ?? "")
      .join("");
    if (!text) throw new Error("Anthropic returned no text");
    return {
      text,
      inputTokens: j.usage?.input_tokens ?? 0,
      outputTokens: j.usage?.output_tokens ?? 0,
    };
  }
}

/** Pull the first JSON object out of a model answer (models sometimes wrap it in prose or a code fence). */
export function extractJson(text: string): unknown {
  const a = text.indexOf("{");
  const b = text.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("no JSON found");
  return JSON.parse(text.slice(a, b + 1));
}
