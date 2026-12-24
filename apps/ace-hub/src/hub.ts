import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";

import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

import {
  decide,
  emergencyStop,
  FileAceRepository,
  OpenAiProvider,
  PERSON,
  recordSpendAuthorization,
  resume,
  runCycle,
  setEmployeeActive,
  unblock,
} from "@hl-bos/ace";
import type { AceState, Ctx, Vendor } from "@hl-bos/ace";
import { AnthropicProvider } from "@hl-bos/agency-os";
import type { AiProvider } from "@hl-bos/agency-os";

import { ceoPage, loginPage } from "./ceo.ts";
import { coolify } from "./coolify.ts";
import type { CoolifyConfig } from "./coolify.ts";
import { mcpFor } from "./mcp.ts";

export interface ApiSettings {
  apiKey: string;
  model: string;
  inputCentsPerMTok: number;
  outputCentsPerMTok: number;
}

export interface HubConfig {
  dataDir: string;
  port: number;
  tokens: { openai: string; anthropic: string; ceo: string };
  api: Record<Vendor, ApiSettings>;
  otherSpendCents: number;
  reportHourUtc: number;
  cycleMinutes: number;
  coolify?: CoolifyConfig;
}

const digest = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > 100_000) throw new Error("Too large.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export function createHub(config: HubConfig, ctx?: Ctx) {
  const c: Ctx = ctx ?? { now: () => new Date(), newId: () => randomUUID() };
  const repo = new FileAceRepository(config.dataDir);
  const deploys = config.coolify ? coolify(config.coolify) : undefined;
  // Set the moment Stop is pressed, so a request already queued behind running work still sees it.
  let stopping = false;

  const providers: Partial<Record<Vendor, AiProvider>> = {};
  if (config.api.openai.apiKey)
    providers.openai = new OpenAiProvider(config.api.openai.apiKey);
  if (config.api.anthropic.apiKey)
    providers.anthropic = new AnthropicProvider(config.api.anthropic.apiKey);

  const applyPrices = (s: AceState) => {
    for (const v of ["openai", "anthropic"] as const) {
      const a = config.api[v];
      if (a.model) s.spend.vendors[v].model = a.model;
      s.spend.vendors[v].inputCentsPerMTok = a.inputCentsPerMTok;
      s.spend.vendors[v].outputCentsPerMTok = a.outputCentsPerMTok;
    }
  };

  let running: Promise<unknown> | undefined;
  const cycle = async () => {
    if (running) return;
    running = (async () => {
      await repo.update(applyPrices);
      return runCycle(repo, {
        providers,
        ctx: c,
        otherSpendCents: config.otherSpendCents,
        reportHourUtc: config.reportHourUtc,
        isStopped: () => Promise.resolve(stopping),
      });
    })();
    try {
      await running;
    } finally {
      running = undefined;
    }
  };

  const send = (
    res: ServerResponse,
    status: number,
    body: string,
    headers: Record<string, string> = {},
  ) => {
    res.writeHead(status, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      // Not "no-referrer": that makes browsers send "Origin: null" on this page's own forms.
      "referrer-policy": "same-origin",
      "x-frame-options": "DENY",
      "content-security-policy":
        "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'",
      ...headers,
    });
    res.end(body);
  };

  const ceoCookie = (req: IncomingMessage) => {
    const m = /(?:^|; )ace=([^;]+)/.exec(req.headers.cookie ?? "");
    return !!m && same(m[1]!, config.tokens.ceo);
  };

  // SameSite cookies are still sent from sibling subdomains, so a form post must come from this host.
  const crossOrigin = (req: IncomingMessage) => {
    const { origin, host } = req.headers;
    if (origin === undefined) return false;
    try {
      return new URL(origin).host !== host;
    } catch {
      return true;
    }
  };

  async function ceo(req: IncomingMessage, res: ServerResponse, path: string) {
    if (req.method === "POST" && crossOrigin(req))
      return send(res, 403, "That request came from another site.");
    const fields = new URLSearchParams(
      req.method === "POST" ? await readBody(req) : "",
    );
    const cookie = (value: string, age: number) => ({
      "set-cookie": `ace=${value}; HttpOnly; Secure; SameSite=Strict; Path=/ceo; Max-Age=${age}`,
      location: "/ceo",
    });
    if (path === "/ceo/login" && req.method === "POST")
      return same(fields.get("key") ?? "", config.tokens.ceo)
        ? send(res, 303, "", cookie(config.tokens.ceo, 12 * 3600))
        : send(res, 401, loginPage("That key was not accepted."));
    if (!ceoCookie(req)) return send(res, path === "/ceo" ? 200 : 401, loginPage());
    if (path === "/ceo/logout") return send(res, 303, "", cookie("", 0));
    if (req.method === "GET")
      return send(res, 200, ceoPage(await repo.load(), c.now()));

    const get = (k: string) => fields.get(k) ?? "";
    const actions: Record<string, (s: AceState) => void> = {
      "/ceo/stop": (s) => emergencyStop(s, PERSON, get("reason"), c),
      "/ceo/resume": (s) => resume(s, PERSON, c),
      "/ceo/decide": (s) =>
        decide(s, PERSON, get("id"), get("verdict") === "approve", get("reason"), c),
      "/ceo/unblock": (s) => unblock(s, PERSON, get("id"), get("answer"), c),
      "/ceo/employee": (s) =>
        setEmployeeActive(s, PERSON, get("id"), get("active") === "1", c),
      "/ceo/spend": (s) =>
        recordSpendAuthorization(
          s,
          PERSON,
          Math.round(Number(get("dollars")) * 100),
          c,
        ),
    };
    const action = actions[path];
    if (!action) return send(res, 404, "Not found");
    if (path === "/ceo/stop") stopping = true;
    try {
      await repo.update(action);
      if (path === "/ceo/resume") stopping = false;
    } catch (e) {
      const why = e instanceof Error ? e.message : "That did not work.";
      return send(res, 400, ceoPage(await repo.load(), c.now(), why));
    }
    return send(res, 303, "", { location: "/ceo" });
  }

  async function mcp(req: IncomingMessage, res: ServerResponse, path: string) {
    // A header where the client supports one; otherwise the key is part of the address the client is given.
    const token =
      /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1] ??
      path.slice("/mcp/".length);
    const vendor = (["openai", "anthropic"] as const).find((v) =>
      same(token, config.tokens[v]),
    );
    if (!vendor) return send(res, 401, "Unauthorized");
    if (req.method !== "POST") return send(res, 405, "Method not allowed");
    const body: unknown = JSON.parse(await readBody(req));
    // Stateless: nothing about a client is kept between requests, so a restart loses no session.
    const transport = new StreamableHTTPServerTransport({ enableJsonResponse: true });
    const server = mcpFor(vendor, repo, c, deploys, () => stopping);
    res.on("close", () => void server.close());
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  }

  const server = createServer((req, res) => {
    // The query string and path are never logged: the path can carry a key.
    const path = (req.url ?? "/").split("?")[0]!;
    const route = async () => {
      if (path === "/health") return send(res, 200, "ok");
      if (path === "/mcp" || path.startsWith("/mcp/")) return mcp(req, res, path);
      if (path === "/ceo" || path.startsWith("/ceo/")) return ceo(req, res, path);
      return send(res, 404, "Not found");
    };
    route().catch((e: unknown) => {
      console.error("request failed:", e instanceof Error ? e.message : "unknown");
      if (!res.headersSent) send(res, 500, "Something went wrong");
    });
  });

  return {
    server,
    repo,
    cycle,
    /** Reads the saved stop, then works on a timer. */
    async start() {
      stopping = (await repo.load()).stop.active;
      const tick = () =>
        void cycle().catch((e: unknown) =>
          console.error("cycle failed:", e instanceof Error ? e.message : "unknown"),
        );
      const timer = setInterval(tick, config.cycleMinutes * 60_000);
      server.on("close", () => clearInterval(timer));
      server.listen(config.port);
      tick();
    },
  };
}
