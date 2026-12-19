// ai-gateway — the single authenticated door to every model (Stage A V0 scaffolding).
//
// Flow: authenticate -> ai.begin_run (enforces ai.run.create, reserves the worst case against the
// budget) -> select provider adapter by ai.providers.kind -> generate -> compute cost from ai.models
// pricing -> ai.finish_run (real tokens + cost) or ai.finish_run_unknown (billing cannot be known).
// The money rules live in _shared/ai/gateway-core.ts and are tested without a network.
//
// Needs migration 0069 for the reservation and unknown-billing functions. NOT DEPLOYED, and must not be
// deployed before 0069 is applied (see docs/agency-os/master/06-ai-gateway-remediation-plan.md).
// With no live key, only the mock provider is selectable.
//
// deno-lint-ignore-file no-explicit-any
import { createClient } from "jsr:@supabase/supabase-js@2";
import type { AiProvider } from "../_shared/ai/provider.ts";
import { MockProvider } from "../_shared/ai/mock.ts";
import { AnthropicProvider } from "../_shared/ai/anthropic.ts";
import { redact } from "../_shared/ai/redact.ts";
import { handleGateway } from "../_shared/ai/gateway-core.ts";
import { ProviderError } from "../_shared/ai/provider.ts";

function resolverFor(admin: any): (ref: string) => Promise<string> {
  // Vault resolver: reads a secret by name from Supabase Vault. Never logs it.
  return async (vaultRef: string) => {
    const name = vaultRef.replace(/^vault:/, "");
    const { data, error } = await admin
      .schema("vault")
      .from("decrypted_secrets")
      .select("decrypted_secret")
      .eq("name", name)
      .single();
    if (error || !data) throw new ProviderError(`missing_secret:${name}`, "no");
    return data.decrypted_secret as string;
  };
}

async function pickProvider(
  admin: any,
  modelKey: string,
): Promise<{ provider: AiProvider; model: any }> {
  const { data: model } = await admin
    .schema("ai")
    .from("models")
    .select("key, provider_key, input_cost, output_cost, is_active")
    .eq("key", modelKey)
    .single();
  if (!model?.is_active) throw new ProviderError("model_inactive", "no");
  const { data: prov } = await admin
    .schema("ai")
    .from("providers")
    .select("kind, is_active, credential_ref")
    .eq("key", model.provider_key)
    .single();
  if (!prov?.is_active) throw new ProviderError("provider_inactive", "no");
  const resolve = resolverFor(admin);
  const provider: AiProvider =
    prov.kind === "mock"
      ? new MockProvider()
      : prov.kind === "anthropic"
        ? new AnthropicProvider(prov.credential_ref, resolve)
        : (() => {
            throw new ProviderError(`provider_unsupported:${prov.kind}`, "no");
          })();
  return { provider, model };
}

Deno.serve(async (req: Request) => {
  try {
    const jwt = req.headers.get("Authorization") ?? "";
    const body = await req.json();

    // caller-scoped client (RLS + auth.uid) for the run lifecycle RPCs
    const caller = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: { headers: { Authorization: jwt } },
      },
    );
    // admin client (service role) only for reading catalog + Vault
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const res = await handleGateway(
      {
        beginRun: async (a) => {
          const { data, error } = await caller.schema("ai").rpc("begin_run", {
            p_tenant: a.tenant,
            p_prompt: a.prompt,
            p_version: a.version,
            p_model: a.model,
            p_correlation: a.correlation,
            p_max_input_tokens: a.maxInputTokens,
            p_max_output_tokens: a.maxOutputTokens,
          });
          return error ? { error: error.message } : { runId: data as number };
        },
        finishRun: async (a) => {
          const { error } = await caller.schema("ai").rpc("finish_run", {
            p_run: a.run,
            p_input_tokens: a.inputTokens,
            p_output_tokens: a.outputTokens,
            p_cost_usd: a.costUsd,
            p_status: a.status,
          });
          return error ? { error: error.message } : {};
        },
        finishRunUnknown: async (run) => {
          const { error } = await caller
            .schema("ai")
            .rpc("finish_run_unknown", { p_run: run });
          return error ? { error: error.message } : {};
        },
        pickProvider: (modelKey) => pickProvider(admin, modelKey),
      },
      body,
    );
    return new Response(JSON.stringify(res.body), {
      status: res.status,
      headers: { "content-type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: redact(String(e)) }), { status: 400 });
  }
});
