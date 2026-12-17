import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { describe, expect, it } from "vitest";

import {
  DatabaseAgencyRepository,
  StateAccessError,
  StateConflictError,
  applyImport,
  createOpportunity,
  emptyState,
  scoreAll,
  setOpportunityLines,
  type AgencyRpc,
  type AgencyState,
  type Ctx,
} from "./index.ts";

const ctx = (): Ctx => {
  let n = 0;
  return {
    now: () => new Date("2026-12-18T12:00:00Z"),
    newId: () => `d${++n}`,
    actor: "test",
  };
};

function build(): AgencyState {
  const s = emptyState();
  const c = ctx();
  applyImport(
    s,
    [{ legalName: "Example Haulage LLC", identifiers: [], facts: [] }],
    "SAMPLE_not_real",
    c,
  );
  const opp = createOpportunity(
    s,
    { companyId: s.companies[0]!.id, pipeline: "hscs_consulting" },
    c,
  );
  setOpportunityLines(
    s,
    opp,
    [
      {
        serviceId: "transportation_consulting",
        quantity: 2,
        oneTimeCents: 100000,
        assumptions: ["fictional"],
        evidence: [],
      },
    ],
    {},
    c,
  );
  return s;
}

// ---- Logic tests against a fake database function set: always run. -----------------------------------------------

function fake(): { rpc: AgencyRpc; saves: number } {
  let version = 0;
  let state: unknown = null;
  const f = { saves: 0, rpc: undefined as unknown as AgencyRpc };
  f.rpc = (fn, args) => {
    if (fn === "load_state")
      return Promise.resolve({ data: { version, state }, error: null });
    if (fn === "save_state") {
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

describe("DatabaseAgencyRepository (fake database)", () => {
  it("loads an empty state when nothing is saved, then round-trips", async () => {
    const f = fake();
    const r = new DatabaseAgencyRepository("t", f.rpc);
    expect(await r.load()).toEqual(emptyState());
    const s = build();
    await r.save(s);
    const back = await new DatabaseAgencyRepository("t", f.rpc).load();
    expect(back).toEqual(JSON.parse(JSON.stringify(s)));
  });

  it("refuses to save before loading", async () => {
    const r = new DatabaseAgencyRepository("t", fake().rpc);
    await expect(r.save(emptyState())).rejects.toThrow(/loaded before/);
  });

  it("a stale save raises a plain conflict error and writes nothing", async () => {
    const f = fake();
    const a = new DatabaseAgencyRepository("t", f.rpc);
    const b = new DatabaseAgencyRepository("t", f.rpc);
    await a.load();
    await b.load();
    await a.save(emptyState());
    await expect(b.save(build())).rejects.toBeInstanceOf(StateConflictError);
    expect(f.saves).toBe(1);
  });

  it("maps a permission error and does not leak database detail for others", async () => {
    const denied: AgencyRpc = () =>
      Promise.resolve({
        data: null,
        error: { code: "42501", message: "secret detail" },
      });
    await expect(
      new DatabaseAgencyRepository("t", denied).load(),
    ).rejects.toBeInstanceOf(StateAccessError);
    const odd: AgencyRpc = () => Promise.resolve({ data: "nonsense", error: null });
    await expect(new DatabaseAgencyRepository("t", odd).load()).rejects.toThrow(
      /unexpected/,
    );
  });
});

// ---- Real database: skipped unless STATE_PSQL is set. ---------------------------------------------------------------
// STATE_PSQL='su postgres -c "psql -X -At -d hlbos"' pnpm --filter @hl-bos/agency-os test db-repository
// Everything runs in one transaction that is rolled back, against a local database with migrations 0001-0068.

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

describe.skipIf(!PSQL)("DatabaseAgencyRepository (real database, rolled back)", () => {
  const lit = (v: unknown) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;

  async function setup() {
    const db = new Session(PSQL!);
    await db.run("\\set VERBOSITY verbose\nbegin;");
    const fx = new URL("../../../supabase/tests/_fixtures.sql.inc", import.meta.url)
      .pathname;
    await db.run(`\\i ${fx}\nselect tests.seed();`);
    const tenant = (await db.run("select tests.uid('tenant_a');")).out
      .split("\n")
      .pop()!;
    const tenantB = (await db.run("select tests.uid('tenant_b');")).out
      .split("\n")
      .pop()!;
    const as = (user: string) =>
      db.run(`select tests.logout();\nselect tests.login_as(tests.uid('${user}'));`);
    const rpcFor = (): AgencyRpc => async (fn, args) => {
      const t = String(args["p_tenant"]);
      const call =
        fn === "load_state"
          ? `agency.load_state('${t}')::text`
          : fn === "save_state"
            ? `agency.save_state('${t}', ${String(args["p_expected_version"])}, ${lit(args["p_state"])})::text`
            : `agency.restore_state('${t}', ${String(args["p_version"])})::text`;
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
    return { db, tenant, tenantB, as, rpcFor };
  }

  it("saves, reloads equal, and the engine scores the reloaded state the same", async () => {
    const { db, tenant, as, rpcFor } = await setup();
    try {
      await as("manager_a");
      const original = build();
      const r1 = new DatabaseAgencyRepository(tenant, rpcFor());
      await r1.load();
      await r1.save(original);
      const back = await new DatabaseAgencyRepository(tenant, rpcFor()).load();
      expect(back).toEqual(JSON.parse(JSON.stringify(original)));
      const now = new Date("2026-12-18T12:00:00Z");
      expect(JSON.stringify(scoreAll(back, now))).toBe(
        JSON.stringify(
          scoreAll(JSON.parse(JSON.stringify(original)) as AgencyState, now),
        ),
      );
    } finally {
      db.close();
    }
  });

  it("a stale save is refused by the database; a viewer cannot save; another tenant cannot read", async () => {
    const { db, tenant, tenantB, as, rpcFor } = await setup();
    try {
      await as("manager_a");
      const a = new DatabaseAgencyRepository(tenant, rpcFor());
      const b = new DatabaseAgencyRepository(tenant, rpcFor());
      await a.load();
      await b.load();
      await a.save(build());
      await expect(b.save(emptyState())).rejects.toBeInstanceOf(StateConflictError);

      await as("viewer_a");
      const v = new DatabaseAgencyRepository(tenant, rpcFor());
      const loaded = await v.load();
      expect(loaded.companies).toHaveLength(1);
      await expect(v.save(loaded)).rejects.toBeInstanceOf(StateAccessError);

      await as("owner_b");
      await expect(
        new DatabaseAgencyRepository(tenant, rpcFor()).load(),
      ).rejects.toBeInstanceOf(StateAccessError);
      const own = new DatabaseAgencyRepository(tenantB, rpcFor());
      expect((await own.load()).companies).toHaveLength(0);
    } finally {
      db.close();
    }
  });
});
