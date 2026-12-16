/** The ONE module in this app that reads process.env. Server-only values; nothing here reaches the browser. */
export interface PrcConfig {
  databaseUrl: string | null;
  publicUrl: string;
  secureCookies: boolean;
}
export function loadConfig(): PrcConfig {
  const e = process.env;
  return {
    databaseUrl: e["PRC_DATABASE_URL"] ?? null,
    publicUrl: e["PRC_PUBLIC_URL"] ?? "http://127.0.0.1:4700",
    secureCookies:
      e["NODE_ENV"] === "production" &&
      (e["PRC_PUBLIC_URL"] ?? "").startsWith("https://"),
  };
}
