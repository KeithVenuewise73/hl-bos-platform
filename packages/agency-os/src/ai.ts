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
  /** The agent task this request belongs to, for per-task cost attribution. */
  taskId?: string;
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

/**
 * Entries that cost or may cost money: every request actually made or held, including answers the checks later
 * rejected and failures whose billing is unknown. Released reservations and template fallbacks cost nothing.
 */
const spends = (x: AiUsage) => x.provider !== "none" && x.status !== "released";

export const usageMonth = (s: AgencyState, now: Date) =>
  (s.aiUsage ?? []).filter((x) => sameMonth(x.at, now) && spends(x));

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
  const u = (s.aiUsage ?? []).filter((x) => sameDay(x.at, now) && spends(x));
  return { calls: u.length, costCents: u.reduce((a, x) => a + x.costCents, 0) };
}

export const costCents = (b: AiBudget, inTok: number, outTok: number) =>
  (inTok * b.inputCentsPerMTok + outTok * b.outputCentsPerMTok) / 1_000_000;

/**
 * A provider failure that says whether the request was billed. `false`: the provider confirmed it did not process the
 * request (the reservation is released). A token count: it was billed for that usage (recorded as spend). `"unknown"`:
 * a timeout or server error where billing cannot be known (the reservation stays counted until a person resolves it).
 */
export class AiProviderError extends Error {
  constructor(
    message: string,
    readonly billed: false | "unknown" | { inputTokens: number; outputTokens: number },
  ) {
    super(message);
  }
}

/**
 * Prices read from Anthropic's published pricing page on 2026-12-18, in cents per million tokens. Documentation only:
 * nothing applies them, because AI stays off until a person sets the prices in Settings. Re-check the page before
 * enabling live AI, because prices change. Haiku 5.5 is priced by prompt length: a prompt over 100,000 tokens costs
 * input 50 / output 250 instead. The published page does not say how failed or interrupted requests are billed.
 */
export const VERIFIED_MODEL_PRICES_2026_12_18 = {
  "claude-haiku-5-5": {
    inputCentsPerMTok: 10,
    outputCentsPerMTok: 50,
    longPromptOver: 100_000,
  },
  "claude-sonnet-5-5": { inputCentsPerMTok: 200, outputCentsPerMTok: 1_000 },
  "claude-opus-5-5": { inputCentsPerMTok: 400, outputCentsPerMTok: 2_000 },
  "claude-fable-5-2": { inputCentsPerMTok: 800, outputCentsPerMTok: 4_000 },
} as const;

/** The largest prompt, in estimated tokens, that the configured prices are valid for. Longer prompts are refused, not guessed. */
export const MAX_PRICED_PROMPT_TOKENS = 100_000;

/** Worst-case cost of a request, in cents: a deliberately high input estimate (1 token per 2 characters) plus the full output allowance. */
export const maxPotentialCents = (b: AiBudget, req: AiRequest): number =>
  costCents(
    b,
    Math.ceil((req.system.length + req.prompt.length) / 2),
    b.maxOutputTokens,
  );

export interface AiRunOptions {
  /**
   * Saves the state. Called after the reservation is made and BEFORE the provider is called, so the hold is durable and,
   * with the database repository, a concurrent writer is refused (stale version) and the call is not made.
   */
  persist?: (s: AgencyState) => Promise<void>;
}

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
    ...(req.taskId ? { taskId: req.taskId } : {}),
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
  opts: AiRunOptions = {},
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
  // RESERVE: everything from the checks to the push runs with no await, so two simultaneous requests in one process
  // cannot both pass on the same remaining budget. The worst case is held before any money can be spent.
  const hold = maxPotentialCents(b, req);
  if ((req.system.length + req.prompt.length) / 2 > MAX_PRICED_PROMPT_TOKENS)
    return fb("the request is longer than the prompt size the configured prices cover");
  const u = usageToday(s, now);
  if (u.calls >= b.dailyCalls) return fb("today's AI call limit is reached");
  if (u.costCents + hold > b.dailyCostCents)
    return fb("this request could exceed today's AI cost limit");
  const m = budgetStatus(s, now);
  if (m.spentCents + hold > m.limitCents)
    return fb(
      "this request could exceed this month's AI spending limit; raising the limit needs the owner's approval",
    );
  const usage: AiUsage = {
    id: `ai_${now.getTime().toString(36)}_${(s.aiUsage?.length ?? 0).toString(36)}`,
    at: now.toISOString(),
    purpose: req.purpose,
    ...(req.agent ? { agent: req.agent } : {}),
    ...(req.taskId ? { taskId: req.taskId } : {}),
    provider: provider.name,
    model: b.model,
    inputTokens: 0,
    outputTokens: 0,
    costCents: hold,
    reservedCents: hold,
    status: "reserved",
  };
  (s.aiUsage ??= []).push(usage);
  if (opts.persist) {
    try {
      await opts.persist(s);
    } catch (e) {
      usage.status = "released";
      usage.costCents = 0;
      return fb(
        `the AI budget hold could not be saved, so no request was made (${e instanceof Error ? e.message.slice(0, 100) : "unknown"})`,
      );
    }
  }
  const settle = async () => {
    try {
      await opts.persist?.(s);
    } catch {
      // The saved hold already counts the worst case, so a failed settlement save can only over-count, never under-count.
    }
  };
  let res: AiResult;
  try {
    res = await provider.complete(req, {
      model: b.model,
      maxOutputTokens: b.maxOutputTokens,
    });
  } catch (e) {
    const why = `the AI request failed (${e instanceof Error ? e.message.slice(0, 120) : "unknown"})`;
    const billed = e instanceof AiProviderError ? e.billed : "unknown";
    if (billed === false) {
      usage.status = "released";
      usage.costCents = 0;
    } else if (billed === "unknown") {
      usage.status = "unsettled"; // keeps counting the worst case until a person resolves it
    } else {
      usage.inputTokens = billed.inputTokens;
      usage.outputTokens = billed.outputTokens;
      usage.costCents = costCents(b, billed.inputTokens, billed.outputTokens);
      usage.status = "settled";
    }
    usage.fellBack = why;
    await settle();
    return { value: fallback(), by: "fallback", reason: why };
  }
  // SETTLE against actual usage. If the provider reports more than the estimate, the larger real figure is recorded.
  usage.inputTokens = res.inputTokens;
  usage.outputTokens = res.outputTokens;
  usage.costCents = costCents(b, res.inputTokens, res.outputTokens);
  usage.status = "settled";
  try {
    const value = parse(res.text);
    await settle();
    return { value, by: "ai" };
  } catch (e) {
    // The answer was rejected, but it was billed: the cost stays counted.
    usage.fellBack = `the AI answer was rejected (${e instanceof Error ? e.message.slice(0, 120) : "invalid"})`;
    await settle();
    return { value: fallback(), by: "fallback", reason: usage.fellBack };
  }
}

/** A person resolves an unsettled request (billing unknown) once the provider's usage report shows what it cost. */
export function resolveUnsettled(
  s: AgencyState,
  id: string,
  actualCents: number,
): void {
  const u = (s.aiUsage ?? []).find((x) => x.id === id);
  if (!u || u.status !== "unsettled")
    throw new Error("No unsettled AI request with that id.");
  if (!(actualCents >= 0)) throw new Error("The cost must be zero or more.");
  u.costCents = actualCents;
  u.status = actualCents === 0 ? "released" : "settled";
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
    let res: Response;
    try {
      res = await this.fetchFn("https://api.anthropic.com/v1/messages", {
        method: "POST",
        // A call that never answers must not hold up everything behind it.
        signal: AbortSignal.timeout(120_000),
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
    } catch {
      // No response at all (timeout, dropped connection): the request may have been processed and billed.
      throw new AiProviderError("Anthropic could not be reached", "unknown");
    }
    if (!res.ok)
      // ASSUMPTION, NOT VERIFIED: Anthropic's pages do not say how failed requests are billed. A 4xx is treated as
      // refused before processing (not billed) and a 5xx as unknown. Reconcile against the Console's usage report
      // before relying on this, and before enabling live AI.
      throw new AiProviderError(
        `Anthropic answered ${res.status}`,
        res.status >= 400 && res.status < 500 ? false : "unknown",
      );
    const j = (await res.json()) as {
      content?: { type: string; text?: string }[];
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    const text = (j.content ?? [])
      .filter((c) => c.type === "text")
      .map((c) => c.text ?? "")
      .join("");
    // An empty answer was still billed: return it with its usage so it is recorded, then the checks reject it.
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
