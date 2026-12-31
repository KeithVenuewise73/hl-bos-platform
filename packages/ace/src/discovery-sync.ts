/**
 * Delivers one discovery run to the Professional Revenue Center's existing import API, one workspace at a time.
 *
 * It searches for nothing, applies to nothing and contacts no one. Each lane goes out with only its own workspace's
 * credential, and every record names that workspace, so the server rejects a credential that belongs to another one.
 */
import { createHash } from "node:crypto";

export interface Lane {
  token: string;
  /** Guards against crossed credentials. May be left out only when one lane is configured: nothing to cross. */
  workspaceId?: string;
}

export interface DiscoveryRun {
  /** Which discovery produced this: kept on the batch as its provenance. */
  source: string;
  /** Records in the import API's v1 shape, by lane name. */
  lanes: Record<string, Record<string, unknown>[]>;
}

/** What is safe to print. The server's reply can quote the records, so it is never passed on whole. */
export interface LaneResult {
  lane: string;
  status: number;
  counts?: Record<string, number>;
  replayed?: true;
  dryRun?: true;
  error?: string;
}

const MAX_RECORDS = 500;
const local = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === "string" && /^[!-~]+$/.test(v);

/** An origin and nothing else: https, or this computer. The value itself is not echoed, as it may hold a password. */
function originOf(value: string, what: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${what} is not a web address.`);
  }
  if (url.protocol !== "https:" && !local.test(url.origin))
    throw new Error(`${what}: credentials are only sent over https.`);
  if (url.href !== `${url.origin}/`)
    throw new Error(`${what} must be only the site's address, with no path or login.`);
  return url.origin;
}

/** What the daily discovery task emits: the import API's own request. It is Keith's alone, so it has one lane. */
export const DAILY_SOURCE = "prc_daily_discovery";

export function readRun(input: unknown): DiscoveryRun {
  if (!isObject(input)) throw new Error("The run file must hold one JSON object.");
  if (!("batch" in input)) return input as unknown as DiscoveryRun;
  const { batch, records, ...rest } = input;
  if (!isObject(batch) || batch["source"] !== DAILY_SOURCE)
    throw new Error(`An import request must have batch.source "${DAILY_SOURCE}".`);
  if (Object.keys(rest).length || !Array.isArray(records) || records.length === 0)
    throw new Error("An import request holds only batch and a non-empty records list.");
  return {
    source: DAILY_SOURCE,
    lanes: { keith: records as Record<string, unknown>[] },
  };
}

/** Builds every request before sending any, so a bad lane stops the whole run. */
export function planSync(run: DiscoveryRun, lanes: Record<string, Lane>) {
  if (typeof run.source !== "string" || !run.source)
    throw new Error("The run needs a source.");
  if (!isObject(run.lanes)) throw new Error("The run needs lanes.");
  const used = Object.values(lanes);
  for (const [name, l] of Object.entries(lanes)) {
    if (
      !isObject(l) ||
      !isText(l.token) ||
      (l.workspaceId !== undefined && !isText(l.workspaceId))
    )
      throw new Error(`Lane "${name}" needs a token and a well-formed workspace id.`);
    if (l.workspaceId === undefined && used.length > 1)
      throw new Error(`Lane "${name}" needs a workspace id.`);
  }
  for (const k of ["token", "workspaceId"] as const)
    if (new Set(used.map((l) => l[k])).size !== used.length)
      throw new Error(`Two lanes share one ${k}. Each workspace needs its own.`);
  return Object.entries(run.lanes)
    .filter(([name, records]) => {
      if (!Array.isArray(records) || !records.every(isObject))
        throw new Error(`Lane "${name}" must be a list of records.`);
      return records.length > 0;
    })
    .map(([name, records]) => {
      const lane = Object.hasOwn(lanes, name) ? lanes[name] : undefined;
      if (!lane) throw new Error(`No credential is configured for lane "${name}".`);
      if (records.length > MAX_RECORDS)
        throw new Error(`Lane "${name}" has more than ${MAX_RECORDS} records.`);
      const stamped = records.map((r, i) => {
        // A row without its own id would be converted by the server, which drops the workspace check.
        if (typeof r["external_source_id"] !== "string" || !r["external_source_id"])
          throw new Error(`Lane "${name}" record ${i} has no external_source_id.`);
        // Without a configured id there is nothing to check a claimed workspace against.
        if (r["workspace_id"] && r["workspace_id"] !== lane.workspaceId)
          throw new Error(`Lane "${name}" record ${i} names another workspace.`);
        return lane.workspaceId ? { ...r, workspace_id: lane.workspaceId } : r;
      });
      const body = JSON.stringify({
        batch: { source: run.source, label: `${name} discovery` },
        records: stamped,
      });
      const hash = createHash("sha256").update(body).digest("hex");
      return { lane: name, token: lane.token, body, key: `sync-${hash}` };
    });
}

function summary(lane: string, status: number, body: unknown): LaneResult {
  const out: LaneResult = { lane, status };
  if (!isObject(body)) return { ...out, error: "unreadable_reply" };
  if (isObject(body["counts"]))
    out.counts = Object.fromEntries(
      ["accepted", "duplicate", "rejected"].flatMap((k) => {
        const n = (body["counts"] as Record<string, unknown>)[k];
        return Number.isInteger(n) ? [[k, n as number]] : [];
      }),
    );
  if (body["replayed"] === true) out.replayed = true;
  if (body["dry_run"] === true) out.dryRun = true;
  const error = body["error"];
  if (typeof error === "string" && /^[a-z_]{1,64}$/.test(error)) out.error = error;
  return out;
}

/**
 * `commit` false asks the server for a preview, which writes nothing. `allowedOrigin` is configured separately from the
 * address, so a mistaken or altered address cannot receive credentials or records.
 */
export async function sync(
  baseUrl: string,
  allowedOrigin: string,
  run: DiscoveryRun,
  lanes: Record<string, Lane>,
  commit: boolean,
  send: typeof fetch = fetch,
): Promise<LaneResult[]> {
  const origin = originOf(baseUrl, "The address");
  if (origin !== originOf(allowedOrigin, "The allowed origin"))
    throw new Error("The address is not the allowed origin. Nothing was sent.");
  const out: LaneResult[] = [];
  for (const r of planSync(run, lanes)) {
    const res = await send(`${origin}/api/v1/discovery/import`, {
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
    // A parse error would quote the reply, so it is dropped.
    const body: unknown = await res.json().catch(() => undefined);
    out.push(summary(r.lane, res.status, body));
  }
  return out;
}
