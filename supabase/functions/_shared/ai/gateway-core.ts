// ai-gateway core: the part of the gateway that decides money and records, separated from Supabase so it can be tested
// without a database or a network. index.ts wires it to the real run-lifecycle RPCs.
//
// Rules this enforces (migration 0069 is the database half):
//   1. The worst case is RESERVED before the provider is called: begin_run receives token ceilings derived on the server
//      from the real prompt and a capped output size. A caller cannot ask for an unbounded call.
//   2. Retries are reserved too (ceilings are multiplied by the attempts allowed) and happen ONLY after a failure the
//      provider confirmed was not billed. No adapter confirms that today, so today nothing retries after a failure.
//   3. A failure is never recorded as free unless it is known to be free:
//        no request was made, or the provider said "not billed"      -> finish_run, cost 0, failed
//        the provider reported usage                                 -> finish_run, real cost, failed
//        billing cannot be known (the default)                       -> finish_run_unknown: the hold keeps counting
//   4. A billed answer that fails structured validation is recorded with its real cost.
//   5. If the ledger cannot be written after a billed call, the caller gets an error, not the text: no unrecorded spend
//      is presented as success. The hold stays counted.
import { redact } from "./redact.ts";
import { validateStructuredOutput } from "./structured.ts";
import { ProviderError } from "./provider.ts";
import type { AiProvider, GenerateResult } from "./provider.ts";

export const MAX_PROMPT_CHARS = 200_000;
export const DEFAULT_OUTPUT_TOKENS = 1024;
export const MAX_OUTPUT_TOKENS = 4096;
export const MAX_ATTEMPTS = 3;

export interface ModelInfo {
  input_cost: number | string;
  output_cost: number | string;
}

export interface GatewayDeps {
  beginRun(a: {
    tenant: string;
    prompt: string;
    version: number;
    model: string;
    correlation: string | null;
    maxInputTokens: number;
    maxOutputTokens: number;
  }): Promise<{ runId?: number; error?: string }>;
  finishRun(a: {
    run: number;
    inputTokens: number;
    outputTokens: number;
    costUsd: number;
    status: "succeeded" | "failed";
  }): Promise<{ error?: string }>;
  finishRunUnknown(run: number): Promise<{ error?: string }>;
  pickProvider(model: string): Promise<{ provider: AiProvider; model: ModelInfo }>;
}

export interface GatewayRequest {
  tenantId?: unknown;
  prompt?: unknown;
  promptKey?: unknown;
  promptVersion?: unknown;
  modelKey?: unknown;
  correlationId?: unknown;
  expectJson?: unknown;
  requiredKeys?: unknown;
  retries?: unknown;
  maxOutputTokens?: unknown;
}

export interface GatewayResponse {
  status: number;
  body: Record<string, unknown>;
}

const fail = (
  status: number,
  error: string,
  extra: Record<string, unknown> = {},
): GatewayResponse => ({
  status,
  body: { error: redact(error), ...extra },
});

/** Worst-case input tokens for a prompt: one token per two characters, plus a small fixed allowance. */
export const inputCeiling = (prompt: string): number =>
  Math.ceil(prompt.length / 2) + 64;

export async function handleGateway(
  deps: GatewayDeps,
  req: GatewayRequest,
): Promise<GatewayResponse> {
  if (typeof req.tenantId !== "string" || !req.tenantId)
    return fail(400, "tenantId is required");
  if (typeof req.prompt !== "string" || !req.prompt)
    return fail(400, "prompt is required");
  if (req.prompt.length > MAX_PROMPT_CHARS)
    return fail(400, `prompt is longer than ${MAX_PROMPT_CHARS} characters`);
  if (typeof req.promptKey !== "string" || typeof req.modelKey !== "string")
    return fail(400, "promptKey and modelKey are required");
  const version = typeof req.promptVersion === "number" ? req.promptVersion : 1;
  const wantOut =
    typeof req.maxOutputTokens === "number" &&
    Number.isInteger(req.maxOutputTokens) &&
    req.maxOutputTokens > 0
      ? req.maxOutputTokens
      : DEFAULT_OUTPUT_TOKENS;
  const maxOut = Math.min(wantOut, MAX_OUTPUT_TOKENS);
  const attempts = Math.max(
    1,
    Math.min(
      typeof req.retries === "number" ? Math.floor(req.retries) : 1,
      MAX_ATTEMPTS,
    ),
  );
  const maxIn = inputCeiling(req.prompt);

  // RESERVE: the ceilings cover every attempt that could be billed.
  const begun = await deps.beginRun({
    tenant: req.tenantId,
    prompt: req.promptKey,
    version,
    model: req.modelKey,
    correlation: typeof req.correlationId === "string" ? req.correlationId : null,
    maxInputTokens: maxIn * attempts,
    maxOutputTokens: maxOut * attempts,
  });
  if (begun.error || begun.runId === undefined)
    return fail(403, begun.error ?? "run was not started");
  const run = begun.runId;

  const finish = async (a: Parameters<GatewayDeps["finishRun"]>[0]) =>
    deps.finishRun(a);

  let model: ModelInfo;
  let provider: AiProvider;
  try {
    ({ provider, model } = await deps.pickProvider(req.modelKey));
  } catch (e) {
    // No request was made, so this is certainly not billed.
    const f = await finish({
      run,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0,
      status: "failed",
    });
    return fail(502, String(e), {
      runId: run,
      billing: "none",
      ...(f.error ? { recordError: redact(f.error) } : {}),
    });
  }

  const cost = (i: number, o: number) =>
    i * Number(model.input_cost) + o * Number(model.output_cost);

  let out: GenerateResult | undefined;
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      out = await provider.generate({
        model: req.modelKey,
        prompt: req.prompt,
        params: { max_tokens: maxOut },
      });
      break;
    } catch (e) {
      lastError = e;
      const confirmedFree = e instanceof ProviderError && e.billed === "no";
      if (!confirmedFree) break; // billing unknown or billed: never send a second request that could be billed again
    }
  }

  if (!out) {
    const billed = lastError instanceof ProviderError ? lastError.billed : "unknown";
    if (billed === "no") {
      const f = await finish({
        run,
        inputTokens: 0,
        outputTokens: 0,
        costUsd: 0,
        status: "failed",
      });
      return fail(502, String(lastError), {
        runId: run,
        billing: "none",
        ...(f.error ? { recordError: redact(f.error) } : {}),
      });
    }
    if (typeof billed === "object") {
      const f = await finish({
        run,
        inputTokens: billed.inputTokens,
        outputTokens: billed.outputTokens,
        costUsd: cost(billed.inputTokens, billed.outputTokens),
        status: "failed",
      });
      return fail(502, String(lastError), {
        runId: run,
        billing: "recorded",
        ...(f.error ? { recordError: redact(f.error) } : {}),
      });
    }
    const u = await deps.finishRunUnknown(run);
    return fail(502, String(lastError), {
      runId: run,
      billing: "unknown",
      ...(u.error ? { recordError: redact(u.error) } : {}),
    });
  }

  const usd = cost(out.inputTokens, out.outputTokens);
  if (req.expectJson) {
    try {
      validateStructuredOutput(out.text, {
        requiredKeys: Array.isArray(req.requiredKeys)
          ? (req.requiredKeys as string[])
          : undefined,
      });
    } catch (e) {
      // The answer was billed even though it is unusable: record the real cost.
      const f = await finish({
        run,
        inputTokens: out.inputTokens,
        outputTokens: out.outputTokens,
        costUsd: usd,
        status: "failed",
      });
      return fail(502, String(e), {
        runId: run,
        billing: "recorded",
        ...(f.error ? { recordError: redact(f.error) } : {}),
      });
    }
  }
  const f = await finish({
    run,
    inputTokens: out.inputTokens,
    outputTokens: out.outputTokens,
    costUsd: usd,
    status: "succeeded",
  });
  if (f.error) {
    // Money was spent and could not be recorded. Do not present it as a success; the hold stays counted.
    return fail(500, "the run could not be recorded", {
      runId: run,
      billing: "unrecorded",
    });
  }
  return { status: 200, body: { runId: run, text: out.text, costUsd: usd } };
}
