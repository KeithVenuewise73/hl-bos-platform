import { AiProviderError } from "./ai.ts";
import type { AiProvider, AiRequest, AiResult } from "./ai.ts";

/**
 * A MOCK AI provider for building and proving the agent runtime without any AI service, key or cost. It is named "mock"
 * in every usage record so a mock answer can never be mistaken for a real one. It answers from a function the test or
 * the caller supplies, counts tokens at about four characters each, and can be told to fail in each way a real provider
 * can (not billed, billed, billing unknown) so the budget and retry paths are exercised for real.
 */
export type MockFailure =
  | { kind: "not_billed"; message?: string }
  | { kind: "billed"; inputTokens: number; outputTokens: number; message?: string }
  | { kind: "unknown"; message?: string }
  | { kind: "garbage"; text: string };

export class MockAiProvider implements AiProvider {
  readonly name = "mock";
  calls = 0;
  readonly requests: AiRequest[] = [];
  private readonly failures: MockFailure[];

  constructor(
    private readonly respond: (req: AiRequest) => string,
    failures: MockFailure[] = [],
  ) {
    this.failures = [...failures];
  }

  complete(
    req: AiRequest,
    o: { model: string; maxOutputTokens: number },
  ): Promise<AiResult> {
    this.calls++;
    this.requests.push(req);
    const f = this.failures.shift();
    if (f?.kind === "not_billed")
      return Promise.reject(
        new AiProviderError(f.message ?? "mock: rejected, not billed", false),
      );
    if (f?.kind === "billed")
      return Promise.reject(
        new AiProviderError(f.message ?? "mock: rejected, billed", {
          inputTokens: f.inputTokens,
          outputTokens: f.outputTokens,
        }),
      );
    if (f?.kind === "unknown")
      return Promise.reject(
        new AiProviderError(f.message ?? "mock: timeout, billing unknown", "unknown"),
      );
    const text = (f?.kind === "garbage" ? f.text : this.respond(req)).slice(
      0,
      o.maxOutputTokens * 4,
    );
    return Promise.resolve({
      text,
      inputTokens: Math.ceil((req.system.length + req.prompt.length) / 4),
      outputTokens: Math.ceil(text.length / 4),
    });
  }
}
