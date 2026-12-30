/** The ONE module in this app that reads process.env. Server-only values; nothing here reaches the browser. */
export interface PrcConfig {
  databaseUrl: string | null;
  publicUrl: string;
  secureCookies: boolean;
  /** Public CA certificate of the database server; set it to get a verified TLS connection. */
  databaseCa: string | null;
  bootstrap: BootstrapConfig | null;
  /** "test" turns on the synthetic drafter. No live provider exists. */
  aiDrafting: string | null;
  /** Monthly ceiling for a paid drafter; 0 refuses anything that costs money. */
  aiBudgetCents: number;
}
export interface BootstrapConfig {
  token: string;
  email: string;
  name: string;
  profile: "keith" | "michelle";
}
/** Too short to guess-proof is refused outright, as is anything incomplete. */
export const MIN_BOOTSTRAP_TOKEN = 32;
function loadBootstrap(e: NodeJS.ProcessEnv): BootstrapConfig | null {
  const token = e["PRC_BOOTSTRAP_TOKEN"]?.trim() ?? "",
    email = e["PRC_BOOTSTRAP_EMAIL"]?.trim().toLowerCase() ?? "",
    name = e["PRC_BOOTSTRAP_NAME"]?.trim() ?? "",
    profile = e["PRC_BOOTSTRAP_PROFILE"]?.trim();
  if (token.length < MIN_BOOTSTRAP_TOKEN || !email.includes("@") || !name) return null;
  if (profile !== "keith" && profile !== "michelle") return null;
  return { token, email, name, profile };
}
export function loadConfig(): PrcConfig {
  const e = process.env;
  return {
    databaseUrl: e["PRC_DATABASE_URL"] ?? null,
    publicUrl: e["PRC_PUBLIC_URL"] ?? "http://127.0.0.1:4700",
    secureCookies:
      e["NODE_ENV"] === "production" &&
      (e["PRC_PUBLIC_URL"] ?? "").startsWith("https://"),
    databaseCa: e["PRC_DATABASE_CA"]?.replaceAll("\\n", "\n") || null,
    bootstrap: loadBootstrap(e),
    aiDrafting: e["PRC_AI_DRAFTING"] ?? null,
    aiBudgetCents: Number(e["PRC_AI_BUDGET_CENTS"] ?? 0),
  };
}
