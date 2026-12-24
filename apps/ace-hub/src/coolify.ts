import { sensitiveIn } from "@hl-bos/ace";

/** Extra to the message scanner: the shapes secrets take in application logs. Errs towards withholding. */
const LOG_SECRET =
  /(token|secret|passw(or)?d|api[_-]?key|private[_-]?key|authorization|cookie|database_url)\w*["']?\s*[=:]|bearer\s+\S{8,}|:\/\/[^/\s:@]+:[^/\s@]+@/i;

/**
 * Coolify, narrowed: only the listed staging applications can be read or deployed, and there is no call that creates,
 * edits, stops or deletes anything. The Coolify token should also be limited to `read` and `deploy`; this list is the
 * second lock, not the only one. Not yet run against a live Coolify server.
 */
export interface CoolifyConfig {
  url: string;
  token: string;
  /** Application UUIDs that are staging. Production apps are simply never listed. */
  staging: string[];
}

export function coolify(config: CoolifyConfig, fetchFn: typeof fetch = fetch) {
  const call = async (uuid: string, path: string, method = "GET") => {
    if (!config.staging.includes(uuid))
      throw new Error("That application is not an authorized staging application.");
    const res = await fetchFn(new URL(path, config.url), {
      method,
      signal: AbortSignal.timeout(30_000),
      headers: { authorization: `Bearer ${config.token}`, accept: "application/json" },
    });
    if (!res.ok) throw new Error(`Coolify answered ${res.status}.`);
    return (await res.json()) as Record<string, unknown>;
  };
  return {
    staging: config.staging,
    async status(uuid: string) {
      const a = await call(uuid, `/api/v1/applications/${encodeURIComponent(uuid)}`);
      // Only these fields: the full record can carry secrets.
      return { uuid, name: a["name"], status: a["status"], branch: a["git_branch"] };
    },
    async logs(uuid: string) {
      const a = await call(
        uuid,
        `/api/v1/applications/${encodeURIComponent(uuid)}/logs?lines=100`,
      );
      const text = typeof a["logs"] === "string" ? a["logs"] : "";
      return text
        .split("\n")
        .map((l) =>
          sensitiveIn(l) || LOG_SECRET.test(l)
            ? "[line withheld: looked sensitive]"
            : l,
        )
        .join("\n");
    },
    async deploy(uuid: string) {
      await call(uuid, `/api/v1/deploy?uuid=${encodeURIComponent(uuid)}`, "POST");
      return { uuid, requested: true };
    },
  };
}
