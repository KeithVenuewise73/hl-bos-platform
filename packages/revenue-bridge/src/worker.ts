// The same processing for a Cloudflare Worker: one prospect in; assessment,
// private demo and unsent proposal out. It stores nothing and sends nothing;
// the Site keeps the result against the same prospect ID, behind its own
// sign-in.
//
// The Node adapter's address checks are applied before the first request and
// before every redirect hop (the same url.ts). What a Worker cannot do is pin
// the address it connects to, so a DNS answer could change between the check
// and the fetch. That is acceptable only while the Worker has no private
// network binding: use the public `fetch`, never a VPC or service binding.

import {
  ipBlockedReason,
  resolveAndValidate,
  SsrfError,
  validateRedirect,
  validateUrl,
} from "../../../supabase/functions/_shared/discovery/url.ts";
import type { FetchResult } from "../../../supabase/functions/_shared/discovery/scan.ts";
import { SCANNER_USER_AGENT, type WebEgress } from "@hl-bos/presence-scanner";

import { assessBatch, type Assessment } from "./assess.ts";
import {
  buildDemo,
  checkPrices,
  demoVersion,
  NotEligibleError,
  proposalDraft,
  type PlanningPrices,
} from "./deliverables.ts";
import { readExport } from "./input.ts";

export const CONTRACT = "hlg.revenue-processing.v1";

export interface WorkerEgressOptions {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  resolve?: (host: string) => Promise<string[]>;
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
}

/** Public DNS over HTTPS. A failed lookup throws; an unknown name is empty. */
function dnsOverHttps(get: WorkerEgressOptions["fetch"]) {
  return async (host: string): Promise<string[]> => {
    const answers = await Promise.all(
      ["A", "AAAA"].map(async (type) => {
        const res = await get(
          `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`,
          {
            headers: { accept: "application/dns-json" },
            signal: AbortSignal.timeout(5000),
          },
        );
        if (!res.ok) throw new Error(`DNS lookup failed (HTTP ${res.status})`);
        const body = (await res.json()) as {
          Answer?: { type: number; data: string }[];
        };
        return (body.Answer ?? [])
          .filter((a) => a.type === 1 || a.type === 28)
          .map((a) => a.data);
      }),
    );
    return answers.flat();
  };
}

export function createWorkerEgress(opts: WorkerEgressOptions): WebEgress {
  const resolve = opts.resolve ?? dnsOverHttps(opts.fetch);
  const maxBytes = opts.maxBytes ?? 5_000_000;
  const maxRedirects = opts.maxRedirects ?? 5;

  const check = async (url: URL) => {
    // A business website is a public domain name, never a bare address.
    const host = url.hostname;
    const literal = host.startsWith("[") || /^[\d.]+$/.test(host);
    if (literal || ipBlockedReason(host) || !host.replace(/\.$/, "").includes("."))
      throw new SsrfError("internal_hostname");
    await resolveAndValidate(host, resolve);
  };

  const read = async (res: Response) => {
    const reader = (res.body as ReadableStream<Uint8Array> | null)?.getReader();
    const decoder = new TextDecoder();
    let body = "";
    let bytes = 0;
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        // Reported past the cap so the scanner fails it as too large.
        return { body: "", bytes: maxBytes + 1 };
      }
      body += decoder.decode(value, { stream: true });
    }
    return { body: body + decoder.decode(), bytes };
  };

  const follow = async (raw: string, accept: string): Promise<FetchResult> => {
    let current = validateUrl(raw);
    const chain: string[] = [];
    const signal = AbortSignal.timeout(opts.timeoutMs ?? 10_000);
    for (;;) {
      await check(current);
      const res = await opts.fetch(current.toString(), {
        redirect: "manual",
        signal,
        headers: { "user-agent": SCANNER_USER_AGENT, accept },
      });
      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location) {
        await res.body?.cancel();
        if (chain.length >= maxRedirects) throw new SsrfError("too_many_redirects");
        current = validateRedirect(location, current.toString());
        chain.push(current.toString());
        continue;
      }
      const headers: Record<string, string> = {};
      res.headers.forEach((v, k) => (headers[k] = v));
      return {
        status: res.status,
        finalUrl: current.toString(),
        redirectChain: chain,
        headers,
        contentType: headers["content-type"] ?? "",
        ...(await read(res)),
      };
    }
  };

  return {
    resolve,
    online: async () => {
      try {
        return (await resolve("one.one.one.one")).length > 0;
      } catch {
        return false;
      }
    },
    fetchPage: (url) => follow(url, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1"),
    fetchRobots: async (origin) => {
      try {
        const r = await follow(`${origin}/robots.txt`, "text/plain,*/*;q=0.1");
        if (r.bytes > 500_000) return undefined;
        return { status: r.status, body: r.status === 200 ? r.body : "" };
      } catch {
        return undefined;
      }
    },
  };
}

export interface ProcessRequest {
  record: Record<string, unknown>;
  sectors?: Record<string, string>;
  /** Internal notes only; never in the message to the prospect. */
  prices?: PlanningPrices;
}

export interface ProcessResponse {
  contract: typeof CONTRACT;
  prospectId: string;
  /** Changes with every new scan or changed record. Store results under it. */
  version: string;
  assessment: Assessment;
  demo: { html: string; draft: unknown } | null;
  /** Why there is no demo. */
  demoRefused: string | null;
  /** Never sent by this code. */
  proposal: string | null;
}

export class BadRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BadRequestError";
  }
}

export async function processRecord(
  request: ProcessRequest,
  deps: {
    egress: WebEgress;
    now: () => Date;
    newId: () => string;
    actor: string;
  },
): Promise<ProcessResponse> {
  const { records, rejected } = readExport(
    JSON.stringify({ records: [request.record], sectors: request.sectors ?? {} }),
  );
  const record = records[0];
  if (!record) throw new BadRequestError(rejected[0]?.reason ?? "no record");
  if (request.prices !== undefined)
    try {
      checkPrices(request.prices);
    } catch {
      throw new BadRequestError("prices are not valid figures");
    }
  const run = await assessBatch(records, [], {
    egress: deps.egress,
    now: deps.now,
    actor: deps.actor,
    limit: 1,
    save: () => Promise.resolve(),
  });
  const assessment = run.assessments[0]!;
  let demo: ProcessResponse["demo"] = null;
  let demoRefused: string | null = null;
  try {
    demo = await buildDemo(assessment, { ...deps, previous: undefined });
  } catch (e) {
    if (!(e instanceof NotEligibleError)) throw e;
    demoRefused = e.message;
  }
  return {
    contract: CONTRACT,
    prospectId: record.id,
    version: demoVersion(assessment),
    assessment,
    demo,
    demoRefused,
    proposal:
      assessment.status === "assessed"
        ? proposalDraft(assessment, demo !== null, request.prices)
        : null,
  };
}
