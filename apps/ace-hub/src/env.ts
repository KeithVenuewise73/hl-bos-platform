// The one place this app reads the environment. Secrets are read here and are never logged or returned.
import type { HubConfig } from "./hub.ts";

export function configFromEnv(env: NodeJS.ProcessEnv = process.env): HubConfig {
  const need = (name: string) => {
    const v = env[name];
    if (!v || v.length < 32)
      throw new Error(
        `${name} must be set to a random value of at least 32 characters.`,
      );
    return v;
  };
  const tokens = {
    openai: need("ACE_TOKEN_OPENAI"),
    anthropic: need("ACE_TOKEN_ANTHROPIC"),
    ceo: need("ACE_TOKEN_CEO"),
  };
  if (new Set(Object.values(tokens)).size !== 3)
    throw new Error("The three ACE tokens must be different from each other.");
  const price = (name: string) => Number(env[name] ?? 0) || 0;
  const vendor = (V: "OPENAI" | "ANTHROPIC") => ({
    apiKey: env[`${V}_API_KEY`] ?? "",
    model: env[`ACE_${V}_MODEL`] ?? "",
    inputCentsPerMTok: price(`ACE_${V}_INPUT_CENTS_PER_MTOK`),
    outputCentsPerMTok: price(`ACE_${V}_OUTPUT_CENTS_PER_MTOK`),
  });
  const staging = (env["ACE_COOLIFY_STAGING_APPS"] ?? "").split(",").filter(Boolean);
  return {
    dataDir: env["ACE_DATA_DIR"] ?? "/data",
    port: Number(env["PORT"] ?? 8080),
    tokens,
    api: { openai: vendor("OPENAI"), anthropic: vendor("ANTHROPIC") },
    otherSpendCents: price("ACE_OTHER_SPEND_CENTS"),
    reportHourUtc: Number(env["ACE_REPORT_HOUR_UTC"] ?? 11),
    cycleMinutes: Math.max(5, Number(env["ACE_CYCLE_MINUTES"] ?? 30) || 30),
    ...(env["COOLIFY_URL"] && env["COOLIFY_TOKEN"] && staging.length
      ? { coolify: { url: env["COOLIFY_URL"], token: env["COOLIFY_TOKEN"], staging } }
      : {}),
  };
}
