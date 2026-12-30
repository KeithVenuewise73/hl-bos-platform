/**
 * Delivers one discovery run to the Professional Revenue Center's existing import API, one workspace at a time.
 *
 * It searches for nothing, applies to nothing and contacts no one. Each lane goes out with only its own workspace's
 * credential, and every record names that workspace, so the server rejects a credential that belongs to another one.
 */
import { createHash } from "node:crypto";

export interface Lane {
  token: string;
  workspaceId: string;
}

export interface DiscoveryRun {
  /** Which discovery produced this: kept on the batch as its provenance. */
  source: string;
  /** Records in the import API's v1 shape, by lane name. */
  lanes: Record<string, Record<string, unknown>[]>;
}

export interface LaneResult {
  lane: string;
  status: number;
  body: unknown;
}

const MAX_RECORDS = 500;
const local = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;

/** Builds every request before sending any, so a bad lane stops the whole run. */
export function planSync(run: DiscoveryRun, lanes: Record<string, Lane>) {
  if (!run.source) throw new Error("The run needs a source.");
  const used = Object.values(lanes);
  for (const k of ["token", "workspaceId"] as const)
    if (new Set(used.map((l) => l[k])).size !== used.length)
      throw new Error(`Two lanes share one ${k}. Each workspace needs its own.`);
  return Object.entries(run.lanes)
    .filter(([, records]) => records.length > 0)
    .map(([name, records]) => {
      const lane = lanes[name];
      if (!lane) throw new Error(`No credential is configured for lane "${name}".`);
      if (records.length > MAX_RECORDS)
        throw new Error(`Lane "${name}" has more than ${MAX_RECORDS} records.`);
      const stamped = records.map((r, i) => {
        // A row without its own id would be converted by the server, which drops the workspace check.
        if (!r["external_source_id"])
          throw new Error(`Lane "${name}" record ${i} has no external_source_id.`);
        if (r["workspace_id"] && r["workspace_id"] !== lane.workspaceId)
          throw new Error(`Lane "${name}" record ${i} names another workspace.`);
        return { ...r, workspace_id: lane.workspaceId };
      });
      const body = JSON.stringify({
        batch: { source: run.source, label: `${name} discovery` },
        records: stamped,
      });
      const hash = createHash("sha256").update(body).digest("hex");
      return { lane: name, token: lane.token, body, key: `sync-${hash}` };
    });
}

/** `commit` false asks the server for a preview, which writes nothing. */
export async function sync(
  baseUrl: string,
  run: DiscoveryRun,
  lanes: Record<string, Lane>,
  commit: boolean,
  send: typeof fetch = fetch,
): Promise<LaneResult[]> {
  const url = new URL(baseUrl);
  if (url.protocol !== "https:" && !local.test(url.origin))
    throw new Error("Credentials are only sent over https.");
  const out: LaneResult[] = [];
  for (const r of planSync(run, lanes)) {
    const res = await send(`${url.origin}/api/v1/discovery/import`, {
      method: "POST",
      // A redirect must not carry the credential somewhere else.
      redirect: "error",
      headers: {
        authorization: `Bearer ${r.token}`,
        "content-type": "application/json",
        "idempotency-key": r.key,
        ...(commit ? {} : { "x-dry-run": "1" }),
      },
      body: r.body,
    });
    out.push({ lane: r.lane, status: res.status, body: await res.json() });
  }
  return out;
}
