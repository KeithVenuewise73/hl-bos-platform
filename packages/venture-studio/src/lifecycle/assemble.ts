/**
 * The assembler: turns a validated record-keeping specification into a small, dependency-free Node service with its
 * own tests. The output is real source that runs; nothing here fakes a capability it does not write.
 */
import type { BuildSpec, SpecEntity } from "./spec";

const json = (v: unknown) => JSON.stringify(v, null, 2);

const STORE = `import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { validate } from "./validate.mjs";

/** File-backed records, separated by customer. No record is reachable without its customer id. */
export function createStore(file) {
  let data = {};
  if (file) {
    try {
      data = JSON.parse(readFileSync(file, "utf8"));
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
  }
  const persist = () => {
    if (!file) return;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file + ".tmp", JSON.stringify(data));
    renameSync(file + ".tmp", file);
  };
  const bucket = (tenant, entity) => {
    if (!tenant) throw new Error("A customer is required.");
    const t = (data[tenant] ??= Object.create(null));
    return (t[entity] ??= []);
  };
  return {
    create(tenant, entity, input) {
      const record = { id: randomUUID(), ...validate(entity, input) };
      bucket(tenant, entity).push(record);
      persist();
      return record;
    },
    list: (tenant, entity) => [...bucket(tenant, entity)],
    get: (tenant, entity, id) => bucket(tenant, entity).find((r) => r.id === id) ?? null,
    update(tenant, entity, id, input) {
      const rows = bucket(tenant, entity);
      const i = rows.findIndex((r) => r.id === id);
      if (i < 0) return null;
      const { id: _ignored, ...current } = rows[i];
      rows[i] = { id, ...validate(entity, { ...current, ...input }) };
      persist();
      return rows[i];
    },
    remove(tenant, entity, id) {
      const rows = bucket(tenant, entity);
      const i = rows.findIndex((r) => r.id === id);
      if (i < 0) return false;
      rows.splice(i, 1);
      persist();
      return true;
    },
  };
}
`;

const VALIDATE = `import { schema } from "./schema.mjs";

export class Invalid extends Error {}

export function validate(entity, input) {
  const fields = Object.hasOwn(schema, entity) ? schema[entity] : null;
  if (!fields) throw new Invalid("Unknown record type.");
  if (input === null || typeof input !== "object" || Array.isArray(input)) throw new Invalid("A record object is required.");
  const names = new Set(fields.map((f) => f.name));
  for (const key of Object.keys(input)) if (!names.has(key)) throw new Invalid("Unknown field: " + key);
  const out = {};
  for (const f of fields) {
    const v = input[f.name];
    if (v === undefined || v === null || v === "") {
      if (f.required) throw new Invalid(f.name + " is required.");
      continue;
    }
    const ok =
      f.type === "number" ? typeof v === "number" && Number.isFinite(v)
      : f.type === "boolean" ? typeof v === "boolean"
      : f.type === "date" ? typeof v === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
      : typeof v === "string" && v.length <= 2000;
    if (!ok) throw new Invalid(f.name + " must be a " + f.type + ".");
    out[f.name] = v;
  }
  return out;
}
`;

const SERVER = `import { createServer } from "node:http";
import { createHash, timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createStore } from "./store.mjs";
import { schema } from "./schema.mjs";
import { Invalid } from "./validate.mjs";

const digest = (s) => createHash("sha256").update(s).digest();

/** tokens: { customerId: secret }. A request acts only for the customer whose secret it presents. */
export function createApp({ store, tokens }) {
  const entries = Object.entries(tokens).map(([tenant, t]) => [tenant, digest(t)]);
  const tenantFor = (header) => {
    const m = /^Bearer (.+)$/.exec(header ?? "");
    if (!m) return null;
    const d = digest(m[1]);
    return entries.find(([, h]) => timingSafeEqual(h, d))?.[0] ?? null;
  };
  return createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { "content-type": "application/json", "x-content-type-options": "nosniff", "cache-control": "no-store" });
      res.end(body === undefined ? "" : JSON.stringify(body));
    };
    try {
      const path = new URL(req.url, "http://local").pathname.split("/").filter(Boolean);
      if (path[0] === "health") return send(200, { ok: true });
      const tenant = tenantFor(req.headers.authorization);
      if (!tenant) return send(401, { error: "Sign in required." });
      const [root, entity, id] = path;
      if (root !== "api" || !Object.hasOwn(schema, entity ?? "")) return send(404, { error: "Not found." });
      let body = {};
      if (req.method === "POST" || req.method === "PATCH") {
        let raw = "";
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 100_000) return send(413, { error: "Too large." });
        }
        try { body = JSON.parse(raw); } catch { return send(400, { error: "Not valid JSON." }); }
      }
      if (req.method === "GET" && !id) return send(200, store.list(tenant, entity));
      if (req.method === "GET") { const r = store.get(tenant, entity, id); return r ? send(200, r) : send(404, { error: "Not found." }); }
      if (req.method === "POST" && !id) return send(201, store.create(tenant, entity, body));
      if (req.method === "PATCH" && id) { const r = store.update(tenant, entity, id, body); return r ? send(200, r) : send(404, { error: "Not found." }); }
      if (req.method === "DELETE" && id) return store.remove(tenant, entity, id) ? send(204) : send(404, { error: "Not found." });
      return send(405, { error: "Not allowed." });
    } catch (e) {
      if (e instanceof Invalid) return send(400, { error: e.message });
      console.error(e);
      return send(500, { error: "Something went wrong." });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tokens = JSON.parse(process.env.APP_TOKENS ?? "{}");
  if (!Object.keys(tokens).length) throw new Error("Set APP_TOKENS before starting.");
  createApp({ store: createStore(process.env.DATA_FILE ?? "data/records.json"), tokens })
    .listen(Number(process.env.PORT ?? 8080));
}
`;

const sample = (e: SpecEntity): Record<string, unknown> =>
  Object.fromEntries(
    e.fields.map((f) => [
      f.name,
      f.type === "number"
        ? 3
        : f.type === "boolean"
          ? true
          : f.type === "date"
            ? "2026-01-15"
            : "Sample",
    ]),
  );

const unitTest = (e: SpecEntity) => `import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore } from "../src/store.mjs";

const good = ${json(sample(e))};

test("${e.name}: create, read, update, delete", () => {
  const s = createStore();
  const r = s.create("a", "${e.name}", good);
  assert.equal(s.list("a", "${e.name}").length, 1);
  assert.ok(s.update("a", "${e.name}", r.id, {}));
  assert.ok(s.remove("a", "${e.name}", r.id));
  assert.equal(s.get("a", "${e.name}", r.id), null);
});

test("${e.name}: refuses missing and unknown fields", () => {
  const s = createStore();
  assert.throws(() => s.create("a", "${e.name}", {}), /required/);
  assert.throws(() => s.create("a", "${e.name}", { ...good, surprise: 1 }), /Unknown field/);
});
`;

const integrationTest = (spec: BuildSpec) => `import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../src/server.mjs";
import { createStore } from "../src/store.mjs";

const samples = ${json(Object.fromEntries(spec.entities.map((e) => [e.name, sample(e)])))};
const tokens = { a: "test-token-a", b: "test-token-b" };

async function withApp(file, fn) {
  const app = createApp({ store: createStore(file), tokens });
  await new Promise((ok) => app.listen(0, "127.0.0.1", ok));
  const base = "http://127.0.0.1:" + app.address().port;
  const call = async (path, { who, method = "GET", body } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: who ? { authorization: "Bearer " + tokens[who] } : {},
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };
  try { await fn(call); } finally { app.close(); }
}

test("access control: no token, no data; one customer cannot see another", async () => {
  await withApp(undefined, async (call) => {
    for (const [name, body] of Object.entries(samples)) {
      assert.equal((await call("/api/" + name)).status, 401);
      const made = await call("/api/" + name, { who: "a", method: "POST", body });
      assert.equal(made.status, 201);
      assert.deepEqual((await call("/api/" + name, { who: "b" })).body, []);
      for (const method of ["GET", "DELETE"])
        assert.equal((await call("/api/" + name + "/" + made.body.id, { who: "b", method })).status, 404);
      assert.equal((await call("/api/" + name, { who: "a", method: "POST", body: {} })).status, 400);
    }
  });
});

test("records survive a restart", async () => {
  const dir = mkdtempSync(join(tmpdir(), "app-"));
  const file = join(dir, "r.json");
  try {
    for (const [name, body] of Object.entries(samples))
      await withApp(file, async (call) => void (await call("/api/" + name, { who: "a", method: "POST", body })));
    await withApp(file, async (call) => {
      for (const name of Object.keys(samples)) assert.equal((await call("/api/" + name, { who: "a" })).body.length, 1);
    });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
`;

export function assembleFiles(spec: BuildSpec): Record<string, string> {
  const files: Record<string, string> = {
    "package.json": json({
      name: spec.slug,
      version: "0.1.0",
      private: true,
      type: "module",
      engines: { node: ">=22" },
      scripts: { start: "node src/server.mjs", test: "node --test test/" },
    }),
    "src/schema.mjs": `export const schema = ${json(Object.fromEntries(spec.entities.map((e) => [e.name, e.fields])))};\n`,
    "src/validate.mjs": VALIDATE,
    "src/store.mjs": STORE,
    "src/server.mjs": SERVER,
    "test/integration.test.mjs": integrationTest(spec),
    Dockerfile: `FROM node:22-alpine\nWORKDIR /app\nCOPY package.json ./\nCOPY src ./src\nUSER node\nENV DATA_FILE=/tmp/records.json\nEXPOSE 8080\nCMD ["node","src/server.mjs"]\n`,
    ".gitignore": "data/\n.env\n",
  };
  for (const e of spec.entities) files[`test/unit-${e.name}.test.mjs`] = unitTest(e);
  return files;
}
