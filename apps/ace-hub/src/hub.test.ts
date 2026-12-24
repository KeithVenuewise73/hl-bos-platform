import { mkdtemp, rm } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { auditIntact, performance, REVIEW_DIMENSIONS } from "@hl-bos/ace";

import { coolify } from "./coolify.ts";
import { configFromEnv } from "./env.ts";
import { createHub } from "./hub.ts";

const KEYS = {
  openai: "o".repeat(40),
  anthropic: "a".repeat(40),
  ceo: "c".repeat(40),
};
const none = { apiKey: "", model: "", inputCentsPerMTok: 0, outputCentsPerMTok: 0 };

let dir: string;
let base: string;
let hub: ReturnType<typeof createHub>;

const boot = async () => {
  hub = createHub({
    dataDir: dir,
    port: 0,
    tokens: KEYS,
    api: { openai: none, anthropic: none },
    otherSpendCents: 0,
    reportHourUtc: 0,
    cycleMinutes: 60,
  });
  await new Promise<void>((done) => hub.server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(hub.server.address() as AddressInfo).port}`;
};
const halt = () => new Promise((done) => hub.server.close(done));

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "ace-hub-"));
  await boot();
});
afterEach(async () => {
  await halt();
  await rm(dir, { recursive: true, force: true });
});

const connect = async (vendor: "openai" | "anthropic") => {
  const client = new Client({ name: `test-${vendor}`, version: "1" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${base}/mcp`), {
      requestInit: { headers: { authorization: `Bearer ${KEYS[vendor]}` } },
    }),
  );
  return client;
};
const call = async (
  client: Client,
  name: string,
  args: Record<string, unknown> = {},
) => {
  const r = await client.callTool({ name, arguments: args });
  const text = (r.content as { text: string }[])[0]!.text;
  return { error: r.isError === true, text };
};
const work = async (client: Client) =>
  (
    JSON.parse((await call(client, "list_my_work")).text) as {
      work: { taskId: string; title: string; action: string }[];
    }
  ).work;

const ceo = (action: string, body: Record<string, string>, key = KEYS.ceo) =>
  fetch(`${base}/ceo/${action}`, {
    method: "POST",
    redirect: "manual",
    headers: { cookie: `ace=${key}` },
    body: new URLSearchParams(body),
  });

const approveAll = Object.fromEntries(
  REVIEW_DIMENSIONS.map((d) => [d, { rating: "pass", note: "checked" }]),
);

describe("ACE hub", () => {
  it("carries work between two providers with nobody moving it, and survives a restart", async () => {
    await hub.cycle();
    const [openai, anthropic] = [await connect("openai"), await connect("anthropic")];
    // The Business Development Manager is owned by the CRO (openai) and reviewed by engineering (anthropic).
    const [first] = await work(openai);
    expect(first?.action).toBe("submit_work");
    expect((await work(anthropic)).map((w) => w.taskId)).not.toContain(first!.taskId);
    const taskId = first!.taskId;

    // The other provider cannot read or answer it.
    expect((await call(anthropic, "get_task", { taskId })).error).toBe(true);
    expect((await call(anthropic, "submit_work", { taskId, body: "x" })).error).toBe(
      true,
    );

    expect((await call(openai, "acknowledge", { taskId })).error).toBe(false);
    await halt();
    await boot();
    const [o2, a2] = [await connect("openai"), await connect("anthropic")];
    expect((await call(o2, "submit_work", { taskId, body: "Draft plan." })).error).toBe(
      false,
    );
    expect((await work(a2)).find((w) => w.taskId === taskId)?.action).toBe(
      "submit_review",
    );
    expect((await call(a2, "get_task", { taskId })).text).toContain("Draft plan.");
    expect(
      (
        await call(a2, "submit_review", {
          taskId,
          verdict: "approve",
          findings: approveAll,
        })
      ).error,
    ).toBe(false);

    const state = await hub.repo.load();
    const task = state.tasks.find((t) => t.id === taskId)!;
    expect(task.status).toBe("completed");
    expect(task.assurance).toBe("independent");
    expect(state.messages.map((m) => m.channel)).toContain("connector");
    expect(state.reports).toHaveLength(1);
    expect(auditIntact(state)).toBe(true);
  });

  it("starts delegated work at once, queues reserved work for Keith, and keeps going", async () => {
    const openai = await connect("openai");
    const tools = (await openai.listTools()).tools.map((t) => t.name);
    expect(tools.join()).not.toMatch(/approve|decide|spend|resume|deploy|send/);
    const propose = (title: string, extra: Record<string, unknown>) =>
      call(openai, "propose_task", { title, brief: "b", ownerRole: "cto", ...extra });
    await propose("Research", { actions: ["research"], askCeo: true });
    expect((await propose("Buy it", { actions: ["purchase"] })).error).toBe(true);
    await propose("Buy it", {
      actions: ["purchase"],
      recommendation: "Wait",
      evidence: ["not tested"],
    });
    await propose("Unknown kind", {
      actions: ["launch_rocket"],
      recommendation: "No",
      evidence: ["unknown"],
    });
    let s = await hub.repo.load();
    expect(s.tasks.map((t) => t.status)).toEqual([
      "approved",
      "awaiting_approval",
      "awaiting_approval",
    ]);
    expect(performance(s, new Date()).unnecessaryRequests).toBe(1);
    await hub.cycle();
    s = await hub.repo.load();
    expect(s.tasks[0]?.status).toBe("assigned");
    expect(s.tasks[1]?.status).toBe("awaiting_approval");

    expect(
      (await ceo("decide", { id: s.approvals[0]!.id, verdict: "approve" }, KEYS.openai))
        .status,
    ).toBe(401);
    expect(
      (await ceo("decide", { id: s.approvals[0]!.id, verdict: "approve" })).status,
    ).toBe(303);
    s = await hub.repo.load();
    expect(s.tasks[1]?.status).toBe("approved");
  });

  it("stops everything from the CEO page, across a restart", async () => {
    await hub.cycle();
    await ceo("stop", { reason: "test" });
    await halt();
    await boot();
    const openai = await connect("openai");
    expect(await work(openai)).toEqual([]);
    const before = (await hub.repo.load()).messages.length;
    await hub.cycle();
    const s = await hub.repo.load();
    expect(s.stop.active).toBe(true);
    expect(s.messages.length).toBe(before);
  });

  it("refuses bad keys, and lets Keith set a limit no higher than $50", async () => {
    for (const bad of ["/mcp", "/mcp/nope", `/mcp/${KEYS.ceo}`])
      expect((await fetch(base + bad, { method: "POST", body: "{}" })).status).toBe(
        401,
      );
    expect(await (await fetch(`${base}/ceo`)).text()).toContain("Your access key");
    expect((await ceo("spend", { dollars: "51" })).status).toBe(400);
    await ceo("spend", { dollars: "10" });
    expect((await hub.repo.load()).spend.authorizedMonthlyCents).toBe(1000);
  });

  it("limits Coolify to listed staging apps and hides secrets in logs", async () => {
    const seen: string[] = [];
    const fake = (url: URL, init?: RequestInit) => {
      seen.push(`${init?.method} ${url.pathname}${url.search}`);
      return Promise.resolve(
        new Response(JSON.stringify({ logs: "ok\nkey sk-ant-" + "x".repeat(40) })),
      );
    };
    const c = coolify(
      { url: "https://c.test", token: "t", staging: ["stg"] },
      fake as typeof fetch,
    );
    await expect(c.deploy("prod")).rejects.toThrow(/not an authorized staging/);
    expect(seen).toEqual([]);
    expect(await c.logs("stg")).toBe("ok\n[line withheld: looked sensitive]");
    await c.deploy("stg");
    expect(seen.at(-1)).toBe("POST /api/v1/deploy?uuid=stg");
  });

  it("will not start with missing or shared keys", () => {
    expect(() => configFromEnv({})).toThrow(/ACE_TOKEN_OPENAI/);
    expect(() =>
      configFromEnv({
        ACE_TOKEN_OPENAI: KEYS.ceo,
        ACE_TOKEN_ANTHROPIC: KEYS.anthropic,
        ACE_TOKEN_CEO: KEYS.ceo,
      }),
    ).toThrow(/different/);
  });

  it("refuses a CEO form posted from another site", async () => {
    const post = (origin: string) =>
      fetch(`${base}/ceo/stop`, {
        method: "POST",
        redirect: "manual",
        headers: { cookie: `ace=${KEYS.ceo}`, origin },
        body: new URLSearchParams({ reason: "x" }),
      });
    expect((await post("https://staging.example.com")).status).toBe(403);
    expect((await post("null")).status).toBe(403);
    expect((await post(base)).status).toBe(303);
  });

  it("withholds log lines that look like they carry a secret", async () => {
    const logs = [
      "API_TOKEN=abc123def",
      "Authorization: Bearer abcdefgh12345678",
      "postgres://u:hunter2@db/x",
      "redis://:hunter2@cache",
      "APP_KEY=base64stuff",
      "listening on 8080",
    ].join("\n");
    const c = coolify(
      { url: "https://coolify.example", token: "t", staging: ["a"] },
      () => Promise.resolve(new Response(JSON.stringify({ logs }))),
    );
    const out = (await c.logs("a")).split("\n");
    expect(out.slice(0, 5).every((l) => l.startsWith("[line withheld"))).toBe(true);
    expect(out[5]).toBe("listening on 8080");
  });
});
