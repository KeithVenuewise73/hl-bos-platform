// HL-BOS AI provider abstraction (Stage A V0 scaffolding).
//
// One interface in front of every model provider. The ai-gateway function
// selects an adapter by ai.providers.kind and never imports a provider SDK
// directly elsewhere. Credentials are resolved from Vault by reference
// (ai.providers.credential_ref, e.g. "vault:anthropic_api_key") — never read
// from the database, never hard-coded.
//
// V0 status: STRUCTURAL SCAFFOLDING. The MockProvider is used for tests and
// requires no credentials. The AnthropicProvider is present but inert until a
// key is granted at deploy; it is not exercised in V0 validation.

export interface GenerateRequest {
  model: string;
  prompt: string;
  params?: Record<string, unknown>;
}

export interface GenerateResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

export interface AiProvider {
  readonly kind: "anthropic" | "openai" | "gemini" | "mock";
  generate(req: GenerateRequest): Promise<GenerateResult>;
}

// Resolves a Vault reference ("vault:<key>") to a secret value at runtime.
// In production this reads Supabase Vault; in tests it is never called because
// the mock provider needs no credential.
export type SecretResolver = (vaultRef: string) => Promise<string>;

/**
 * A provider failure that says whether the request was billed.
 *   "no"       the provider confirmed it did not process the request (also: no request was made at all)
 *   "unknown"  a timeout or error where billing cannot be known. THIS IS THE DEFAULT: whether a rejected provider call
 *              is billed has not been verified, so no adapter may assume it was not.
 *   {tokens}   the provider reported usage for the failed request, so it was billed for that
 */
export type Billed = "no" | "unknown" | { inputTokens: number; outputTokens: number };

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly billed: Billed = "unknown",
  ) {
    super(message);
    this.name = "ProviderError";
  }
}
