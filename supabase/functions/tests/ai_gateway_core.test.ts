// ai-gateway core: money and recording rules, tested without Supabase or a network (migration 0069 is the DB half).
import {
  DEFAULT_OUTPUT_TOKENS,
  handleGateway,
  inputCeiling,
  MAX_ATTEMPTS,
  MAX_OUTPUT_TOKENS,
  MAX_PROMPT_CHARS,
  type GatewayDeps,
} from "../_shared/ai/gateway-core.ts";
import { ProviderError } from "../_shared/ai/provider.ts";
import type {
  AiProvider,
  GenerateRequest,
  GenerateResult,
} from "../_shared/ai/provider.ts";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error("assertion failed: " + msg);
}
function eq<T>(a: T, b: T, msg: string) {
  if (JSON.stringify(a) !== JSON.stringify(b))
    throw new Error(
      `assertion failed: ${msg} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`,
    );
}

interface Log {
  begin: Parameters<GatewayDeps["beginRun"]>[0][];
  finish: Parameters<GatewayDeps["finishRun"]>[0][];
  unknown: number[];
  generated: GenerateRequest[];
}

function harness(
  generate: (req: GenerateRequest, n: number) => Promise<GenerateResult>,
  over: Partial<GatewayDeps> = {},
) {
  const log: Log = { begin: [], finish: [], unknown: [], generated: [] };
  let n = 0;
  const provider: AiProvider = {
    kind: "mock",
    generate: (req) => {
      log.generated.push(req);
      return generate(req, ++n);
    },
  };
  const deps: GatewayDeps = {
    beginRun: (a) => {
      log.begin.push(a);
      return Promise.resolve({ runId: 7 });
    },
    finishRun: (a) => {
      log.finish.push(a);
      return Promise.resolve({});
    },
    finishRunUnknown: (r) => {
      log.unknown.push(r);
      return Promise.resolve({});
    },
    pickProvider: () =>
      Promise.resolve({
        provider,
        model: { input_cost: 0.000003, output_cost: 0.000015 },
      }),
    ...over,
  };
  return { deps, log };
}
const ok = (text = "hello", i = 100, o = 50): Promise<GenerateResult> =>
  Promise.resolve({ text, inputTokens: i, outputTokens: o, costUsd: 0 });
const req = (extra: Record<string, unknown> = {}) => ({
  tenantId: "t1",
  prompt: "x".repeat(1000),
  promptKey: "seo-content",
  promptVersion: 1,
  modelKey: "m",
  ...extra,
});

Deno.test(
  "reserves the worst case server-side: ceilings come from the real prompt, output is capped",
  async () => {
    const { deps, log } = harness(() => ok());
    await handleGateway(deps, req({ maxOutputTokens: 1_000_000 }));
    eq(
      log.begin[0].maxInputTokens,
      inputCeiling("x".repeat(1000)),
      "input ceiling from prompt length",
    );
    eq(log.begin[0].maxOutputTokens, MAX_OUTPUT_TOKENS, "output capped");
    const d = harness(() => ok());
    await handleGateway(d.deps, req());
    eq(d.log.begin[0].maxOutputTokens, DEFAULT_OUTPUT_TOKENS, "default output");
    eq(
      d.log.generated[0].params?.max_tokens,
      DEFAULT_OUTPUT_TOKENS,
      "provider told the same cap",
    );
  },
);

Deno.test("success records the real tokens and cost", async () => {
  const { deps, log } = harness(() => ok("hi", 1000, 500));
  const r = await handleGateway(deps, req());
  eq(r.status, 200, "status");
  eq(log.finish[0].status, "succeeded", "succeeded");
  eq(log.finish[0].costUsd, 1000 * 0.000003 + 500 * 0.000015, "cost");
  eq(log.unknown.length, 0, "no unknown");
});

Deno.test(
  "a denied begin_run (permission or budget) makes no provider call",
  async () => {
    const { deps, log } = harness(() => ok(), {
      beginRun: () => Promise.resolve({ error: "AI budget exceeded for tenant" }),
    });
    const r = await handleGateway(deps, req());
    eq(r.status, 403, "403");
    eq(log.generated.length, 0, "provider never called");
    eq(log.finish.length + log.unknown.length, 0, "nothing to finish");
  },
);

Deno.test(
  "a failure with unknown billing keeps the hold: finish_run_unknown, never a free failure",
  async () => {
    for (const e of [
      new Error("anthropic_error:500"),
      new ProviderError("timeout", "unknown"),
    ]) {
      const { deps, log } = harness(() => Promise.reject(e));
      const r = await handleGateway(deps, req());
      eq(r.status, 502, "502");
      eq(r.body.billing, "unknown", "reported as unknown");
      eq(log.unknown, [7], "finish_run_unknown called");
      eq(log.finish.length, 0, "finish_run NOT called with cost 0");
    }
  },
);

Deno.test(
  "no retry after a failure whose billing is unknown (a second billed request would exceed the hold)",
  async () => {
    const { deps, log } = harness(() =>
      Promise.reject(new ProviderError("timeout", "unknown")),
    );
    await handleGateway(deps, req({ retries: 3 }));
    eq(log.generated.length, 1, "one provider call only");
  },
);

Deno.test(
  "retries only after a confirmed not-billed failure, and the hold covers every attempt",
  async () => {
    const { deps, log } = harness((_r, n) =>
      n < 3 ? Promise.reject(new ProviderError("busy", "no")) : ok(),
    );
    const r = await handleGateway(deps, req({ retries: 3 }));
    eq(r.status, 200, "succeeds on third attempt");
    eq(log.generated.length, 3, "three provider calls");
    eq(
      log.begin[0].maxInputTokens,
      inputCeiling("x".repeat(1000)) * 3,
      "input hold x3",
    );
    eq(log.begin[0].maxOutputTokens, DEFAULT_OUTPUT_TOKENS * 3, "output hold x3");
    eq(log.finish.length, 1, "one completion, one run");
  },
);

Deno.test("attempts are capped", async () => {
  const { deps, log } = harness(() => Promise.reject(new ProviderError("busy", "no")));
  await handleGateway(deps, req({ retries: 99 }));
  eq(log.generated.length, MAX_ATTEMPTS, "capped");
  eq(log.finish[0].costUsd, 0, "confirmed free");
  eq(log.finish[0].status, "failed", "failed");
});

Deno.test("a failure the provider says was billed records the real cost", async () => {
  const { deps, log } = harness(() =>
    Promise.reject(
      new ProviderError("rejected", { inputTokens: 1000, outputTokens: 10 }),
    ),
  );
  await handleGateway(deps, req());
  eq(log.finish[0].costUsd, 1000 * 0.000003 + 10 * 0.000015, "billed cost");
  eq(log.finish[0].status, "failed", "failed but paid");
});

Deno.test(
  "an answer that fails structured validation is billed: real cost, failed",
  async () => {
    const { deps, log } = harness(() => ok("not json", 2000, 100));
    const r = await handleGateway(deps, req({ expectJson: true }));
    eq(r.status, 502, "502");
    eq(log.finish[0].status, "failed", "failed");
    assert(log.finish[0].costUsd > 0, "cost is NOT zero: the tokens were paid for");
    eq(log.finish[0].inputTokens, 2000, "real tokens");
  },
);

Deno.test(
  "a model or provider that is inactive made no request: free failure",
  async () => {
    const { deps, log } = harness(() => ok(), {
      pickProvider: () => Promise.reject(new ProviderError("model_inactive", "no")),
    });
    const r = await handleGateway(deps, req());
    eq(r.body.billing, "none", "none");
    eq(log.finish[0].costUsd, 0, "free");
    eq(log.generated.length, 0, "no call");
  },
);

Deno.test(
  "if the ledger cannot be written after a billed answer, the caller gets an error, not the text",
  async () => {
    const { deps } = harness(() => ok("secret answer"), {
      finishRun: () => Promise.resolve({ error: "database unavailable" }),
    });
    const r = await handleGateway(deps, req());
    eq(r.status, 500, "500");
    eq(r.body.billing, "unrecorded", "flagged");
    assert(!JSON.stringify(r.body).includes("secret answer"), "text withheld");
  },
);

Deno.test("bad input is refused before anything is reserved", async () => {
  const { deps, log } = harness(() => ok());
  eq((await handleGateway(deps, req({ prompt: "" }))).status, 400, "empty prompt");
  eq(
    (await handleGateway(deps, req({ prompt: "x".repeat(MAX_PROMPT_CHARS + 1) })))
      .status,
    400,
    "huge prompt",
  );
  eq(
    (await handleGateway(deps, { ...req(), tenantId: undefined })).status,
    400,
    "no tenant",
  );
  eq(log.begin.length, 0, "no run begun");
});

Deno.test("secrets in error text are redacted from the response", async () => {
  const { deps } = harness(() =>
    Promise.reject(
      new Error("failed with sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789"),
    ),
  );
  const r = await handleGateway(deps, req());
  assert(
    !JSON.stringify(r.body).includes("sk-ant-api03-abcdefghijklmnopqrstuvwxyz"),
    "key not echoed",
  );
});
