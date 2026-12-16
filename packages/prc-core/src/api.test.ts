import { describe, expect, it } from "vitest";
import { handleImport, hashToken, type Credential, type IngestStore } from "./index.ts";

const WS_A = "aaaaaaaa-0000-4000-8000-00000000000a",
  WS_B = "bbbbbbbb-0000-4000-8000-00000000000b";
const TOKEN = "prc_live_" + "x".repeat(32),
  now = new Date("2026-12-16T12:00:00Z");
function mem(cred: Partial<Credential> = {}) {
  const c: Credential = {
    id: "c1",
    workspaceId: WS_A,
    scopes: ["discovery:import"],
    expiresAt: new Date("2027-01-01"),
    revokedAt: null,
    ...cred,
  };
  const fps = new Set<string>(),
    ids = new Set<string>(),
    batches = new Map<
      string,
      {
        id: string;
        requestHash: string;
        counts: { accepted: number; duplicate: number; rejected: number };
      }
    >(),
    audit: string[] = [],
    rows: { ws: string; id: string }[] = [];
  const store: IngestStore = {
    findCredentialByHash: (h) => Promise.resolve(h === hashToken(TOKEN) ? c : null),
    findBatchByKey: (ws, k) => Promise.resolve(batches.get(ws + k) ?? null),
    knownKeys: () => Promise.resolve({ fingerprints: fps, externalIds: ids }),
    commit: (ws, _s, k, h, plan) => {
      for (const p of plan.preview)
        if (p.status === "accepted") {
          fps.add(p.fingerprint);
          ids.add(p.record.external_source_id);
          rows.push({ ws, id: p.record.external_source_id });
        }
      const id = "batch" + batches.size;
      if (k) batches.set(ws + k, { id, requestHash: h, counts: plan.counts });
      return Promise.resolve({ batchId: id });
    },
    audit: (_w, a) => {
      audit.push(a);
      return Promise.resolve();
    },
  };
  return { store, audit, rows };
}
const rec = (id: string, o: object = {}) => ({
  external_source_id: id,
  employer: "Acme " + id,
  title: "Expert",
  category: "ai_expert_contract",
  ...o,
});
const body = (...r: unknown[]) => ({ batch: { source: "chatgpt-task" }, records: r });
const call = (
  s: IngestStore,
  b: unknown,
  o: { auth?: string | null; key?: string | null; dry?: boolean } = {},
) =>
  handleImport(s, now, {
    authorization: o.auth === undefined ? `Bearer ${TOKEN}` : o.auth,
    idempotencyKey: o.key ?? null,
    dryRun: !!o.dry,
    body: b,
  });

describe("discovery import API", () => {
  it("rejects missing, malformed and unknown credentials", async () => {
    const { store } = mem();
    expect((await call(store, body(rec("1")), { auth: null })).status).toBe(401);
    expect((await call(store, body(rec("1")), { auth: "Bearer short" })).status).toBe(
      401,
    );
    expect(
      (await call(store, body(rec("1")), { auth: "Bearer " + "y".repeat(40) })).status,
    ).toBe(401);
  });
  it("rejects expired and revoked credentials, and wrong scope", async () => {
    expect(
      (await call(mem({ expiresAt: new Date("2026-12-01") }).store, body(rec("1"))))
        .status,
    ).toBe(401);
    expect(
      (await call(mem({ revokedAt: new Date("2026-12-10") }).store, body(rec("1"))))
        .status,
    ).toBe(401);
    const m = mem({ scopes: ["discovery:read_batches"] });
    expect((await call(m.store, body(rec("1")))).status).toBe(403);
    expect(m.rows).toHaveLength(0);
  });
  it("cannot write into another workspace, even by naming it", async () => {
    const m = mem();
    const r = await call(m.store, body(rec("1", { workspace_id: WS_B })));
    expect(r.status).toBe(422);
    expect(m.rows).toHaveLength(0);
  });
  it("imports, then a repeat run creates no duplicates", async () => {
    const m = mem();
    expect((await call(m.store, body(rec("1"), rec("2")))).body["counts"]).toEqual({
      accepted: 2,
      duplicate: 0,
      rejected: 0,
    });
    expect(
      (await call(m.store, body(rec("1"), rec("2"), rec("3")))).body["counts"],
    ).toEqual({ accepted: 1, duplicate: 2, rejected: 0 });
    expect(m.rows.map((r) => r.id)).toEqual(["1", "2", "3"]);
  });
  it("idempotency key replays the same result and refuses a different body", async () => {
    const m = mem();
    const first = await call(m.store, body(rec("1")), { key: "run-1" });
    const again = await call(m.store, body(rec("1")), { key: "run-1" });
    expect(again.body).toMatchObject({
      replayed: true,
      batch_id: first.body["batch_id"],
    });
    expect((await call(m.store, body(rec("2")), { key: "run-1" })).status).toBe(422);
    expect(m.rows).toHaveLength(1);
  });
  it("dry run previews and writes nothing", async () => {
    const m = mem();
    const r = await call(m.store, body(rec("1"), { bad: true }), { dry: true });
    expect(r.body).toMatchObject({
      dry_run: true,
      counts: { accepted: 1, rejected: 1 },
    });
    expect(m.rows).toHaveLength(0);
  });
  it("reports rejected rows and audits denials", async () => {
    const m = mem();
    await call(m.store, body(rec("1")), { auth: "Bearer " + "y".repeat(40) });
    expect(m.audit).toContain("import.denied");
    const r = await call(m.store, body({ ...rec("1"), comp_min: 5, comp_max: 1 }));
    expect(r.status).toBe(422);
    expect(r.body["report"]).toHaveLength(1);
  });
});
