import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { describe, expect, it } from "vitest";

import {
  DatabaseLifecycleRepository,
  LifecycleAccessError,
  LifecycleConflictError,
  type LifecycleRpc,
} from "./db-repository";
import { emptyLifecycle, record, type Decision, type LifecycleState } from "./state";

const decision = (id: string, kind: Decision["decision"] = "defer"): Decision => ({
  id,
  opportunityKey: "sample-opportunity",
  prospectusHash: "sample-hash",
  decision: kind,
  by: "SAMPLE_not_real",
  at: "2026-12-23T12:00:00.000Z",
  note: "it's fictional",
});

function build(): LifecycleState {
  const s = emptyLifecycle();
  record(
    s,
    new Date("2026-12-23T12:00:00Z"),
    "research",
    "prospectus_generated",
    "sample-opportunity",
    "sample-hash",
  );
  return s;
}

// ---- Logic tests against a fake database function set: always run. -----------------------------------------------

function fake(): { rpc: LifecycleRpc; saves: number } {
  let version = 0;
  let state: unknown = null;
  const f = { saves: 0, rpc: undefined as unknown as LifecycleRpc };
  f.rpc = (fn, args) => {
    if (fn === "load_lifecycle_state")
      return Promise.resolve({ data: { version, state }, error: null });
    if (fn === "save_lifecycle_state") {
      if (args["p_expected_version"] !== version)
        return Promise.resolve({
          data: null,
          error: { code: "40001", message: "changed" },
        });
      version += 1;
      state = structuredClone(args["p_state"]);
      f.saves += 1;
      return Promise.resolve({ data: version, error: null });
    }
    return Promise.resolve({ data: null, error: { message: "unsupported" } });
  };
  return f;
}

const failing = (code: string, message: string): LifecycleRpc => {
  return (fn) =>
    Promise.resolve(
      fn === "load_lifecycle_state"
        ? { data: { version: 0, state: null }, error: null }
        : { data: null, error: { code, message } },
    );
};

describe("DatabaseLifecycleRepository (fake database)", () => {
  it("loads an empty lifecycle when nothing is saved, then round-trips", async () => {
    const f = fake();
    const r = new DatabaseLifecycleRepository("t", f.rpc);
    expect(await r.load()).toEqual(emptyLifecycle());
    const s = build();
    await r.save(s);
    expect(await new DatabaseLifecycleRepository("t", f.rpc).load()).toEqual(s);
    await r.save(s); // the same instance carries the new version forward
    expect(f.saves).toBe(2);
  });

  it("refuses to save before loading", async () => {
    const r = new DatabaseLifecycleRepository("t", fake().rpc);
    await expect(r.save(emptyLifecycle())).rejects.toThrow(/loaded before/);
  });

  it("a stale save raises a plain conflict error and writes nothing", async () => {
    const f = fake();
    const a = new DatabaseLifecycleRepository("t", f.rpc);
    const b = new DatabaseLifecycleRepository("t", f.rpc);
    await a.load();
    await b.load();
    await a.save(emptyLifecycle());
    await expect(b.save(build())).rejects.toBeInstanceOf(LifecycleConflictError);
    expect(f.saves).toBe(1);
  });

  it("says plainly when only the CEO may make the change", async () => {
    const r = new DatabaseLifecycleRepository(
      "t",
      failing("42501", "insufficient privilege: vstudio.decision.create required"),
    );
    await r.load();
    await expect(r.save(build())).rejects.toThrow(/Only the CEO/);
  });

  it("maps other permission errors without leaking database detail", async () => {
    const denied: LifecycleRpc = () =>
      Promise.resolve({
        data: null,
        error: { code: "42501", message: "secret detail" },
      });
    const load = new DatabaseLifecycleRepository("t", denied).load();
    await expect(load).rejects.toBeInstanceOf(LifecycleAccessError);
    await expect(load).rejects.not.toThrow(/secret/);
  });

  it("refuses an unexpected answer", async () => {
    const odd: LifecycleRpc = () => Promise.resolve({ data: "nonsense", error: null });
    await expect(new DatabaseLifecycleRepository("t", odd).load()).rejects.toThrow(
      /unexpected/,
    );
  });
});

// ---- Real database: skipped unless STATE_PSQL is set. ---------------------------------------------------------------
// STATE_PSQL='psql -X -At -h <socket dir> -U postgres -d hlbos' pnpm exec vitest run lifecycle/db-repository
// Everything runs in one transaction that is rolled back, against a local database with migrations 0001-0070.

const PSQL = process.env["STATE_PSQL"];

class Session {
  private child: ChildProcessWithoutNullStreams;
  private out = "";
  private err = "";
  private waiters: (() => void)[] = [];
  constructor(cmd: string) {
    this.child = spawn("sh", ["-c", cmd]);
    this.child.stdout.on("data", (d: Buffer) => {
      this.out += d.toString();
      this.wake();
    });
    this.child.stderr.on("data", (d: Buffer) => {
      this.err += d.toString();
      this.wake();
    });
  }
  private wake() {
    this.waiters.splice(0).forEach((w) => w());
  }
  async run(sql: string): Promise<{ out: string; err: string }> {
    this.out = "";
    this.err = "";
    this.child.stdin.write(`${sql}\n\\echo @@DONE@@\n\\warn @@DONE@@\n`);
    while (!(this.out.includes("@@DONE@@") && this.err.includes("@@DONE@@"))) {
      await new Promise<void>((r) => this.waiters.push(r));
    }
    return {
      out: this.out.replace("@@DONE@@", "").trim(),
      err: this.err.replace("@@DONE@@", "").trim(),
    };
  }
  close() {
    this.child.stdin.write("rollback;\n\\q\n");
    this.child.stdin.end();
  }
}

describe.skipIf(!PSQL)(
  "DatabaseLifecycleRepository (real database, rolled back)",
  () => {
    const lit = (v: unknown) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;

    async function setup() {
      const db = new Session(PSQL!);
      await db.run("\\set VERBOSITY verbose\nbegin;");
      const fx = new URL(
        "../../../../supabase/tests/_fixtures.sql.inc",
        import.meta.url,
      ).pathname;
      await db.run(`\\i ${fx}\nselect tests.seed();`);
      const tenant = (await db.run("select tests.uid('tenant_a');")).out
        .split("\n")
        .pop()!;
      const as = (user: string) =>
        db.run(`select tests.logout();\nselect tests.login_as(tests.uid('${user}'));`);
      const rpc: LifecycleRpc = async (fn, args) => {
        const t = String(args["p_tenant"]);
        const call =
          fn === "load_lifecycle_state"
            ? `vstudio.load_lifecycle_state('${t}')::text`
            : fn === "save_lifecycle_state"
              ? `vstudio.save_lifecycle_state('${t}', ${String(args["p_expected_version"])}, ${lit(args["p_state"])})::text`
              : `vstudio.restore_lifecycle_state('${t}', ${String(args["p_version"])})::text`;
        await db.run("savepoint s;");
        const r = await db.run(`select ${call};`);
        const m = /ERROR:\s+(\w{5}):\s+(.*)/.exec(r.err);
        if (m) {
          await db.run("rollback to savepoint s;");
          return { data: null, error: { code: m[1]!, message: m[2]! } };
        }
        await db.run("release savepoint s;");
        return { data: JSON.parse(r.out) as unknown, error: null };
      };
      const repo = () => new DatabaseLifecycleRepository(tenant, rpc);
      return { db, as, repo };
    }

    it("saves and reloads equal; a stale save is refused", async () => {
      const { db, as, repo } = await setup();
      try {
        await as("padmin");
        const a = repo();
        const b = repo();
        await a.load();
        await b.load();
        const original = build();
        await a.save(original);
        expect(await repo().load()).toEqual(original);
        await expect(b.save(emptyLifecycle())).rejects.toBeInstanceOf(
          LifecycleConflictError,
        );
      } finally {
        db.close();
      }
    });

    it("only the CEO adds decisions, nobody alters them, and tenant members have no access", async () => {
      const { db, as, repo } = await setup();
      try {
        await as("padmin");
        const admin = repo();
        const s = await admin.load();
        s.decisions.push(decision("d1"));
        await expect(admin.save(s)).rejects.toThrow(/Only the CEO/);

        await as("powner");
        const ceo = repo();
        const mine = await ceo.load();
        mine.decisions.push(decision("d1"));
        await ceo.save(mine);
        mine.decisions[0] = decision("d1", "approve");
        await expect(ceo.save(mine)).rejects.toThrow(/cannot be altered or removed/);
        expect((await ceo.load()).decisions).toEqual([decision("d1")]);

        await as("owner_a");
        await expect(repo().load()).rejects.toBeInstanceOf(LifecycleAccessError);
      } finally {
        db.close();
      }
    });
  },
);
