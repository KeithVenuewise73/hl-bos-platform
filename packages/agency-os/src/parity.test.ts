// Local engine / database parity for the estimate rules. Skipped unless PARITY_PSQL is set, because it needs a database
// that has migrations 0001-0067 applied. Example (the local test cluster):
//   PARITY_PSQL='su postgres -c "psql -X -At -v ON_ERROR_STOP=0 -d hlbos"' pnpm --filter @hl-bos/agency-os test parity
// It sends the same cases to the TypeScript engine and to agency.set_opportunity_lines and compares the outcome and the
// value. It never touches a Supabase project: it rolls back and only runs where PARITY_PSQL points.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  applyImport,
  createOpportunity,
  emptyState,
  setOpportunityLines,
  type Ctx,
} from "./index.ts";

const PSQL = process.env["PARITY_PSQL"];
const FIXTURES = new URL("../../../supabase/tests/_fixtures.sql.inc", import.meta.url);

interface Case {
  name: string;
  lines: Record<string, unknown>[];
  probability?: number;
  closeInDays?: number;
  /** Both sides must reject, or both accept with the same value. */
  expect: "ok" | "reject";
  value?: number | null;
  /** A difference that is known and written down. The test asserts the difference so it cannot drift silently. */
  divergence?: { engine: "ok" | "reject"; db: "ok" | "reject"; why: string };
}

const L = (o: Record<string, unknown> = {}) => ({
  serviceId: "transportation_consulting",
  quantity: 1,
  assumptions: ["a"],
  ...o,
});

const CASES: Case[] = [
  {
    name: "all four components counted once",
    expect: "ok",
    value: 940000,
    probability: 0.4,
    closeInDays: 30,
    lines: [
      L({
        quantity: 2,
        oneTimeCents: 100000,
        recurringMonthlyCents: 10000,
        recurringMonths: 12,
      }),
      L({ serviceId: "driver_recruitment", quantity: 3, placementCents: 150000 }),
      L({ serviceId: "digital_automation", commissionCents: 50000 }),
    ],
  },
  {
    name: "default recurring term is 12 months",
    expect: "ok",
    value: 120000,
    lines: [L({ recurringMonthlyCents: 10000 })],
  },
  { name: "no amounts stays unknown", expect: "ok", value: null, lines: [L()] },
  { name: "empty estimate stays unknown", expect: "ok", value: null, lines: [] },
  {
    name: "unknown line beside a known line is left out, not zero",
    expect: "ok",
    value: 5000,
    lines: [L(), L({ serviceId: "fleet_management", oneTimeCents: 5000 })],
  },
  {
    name: "zero is a real amount",
    expect: "ok",
    value: 0,
    lines: [L({ oneTimeCents: 0 })],
  },
  {
    name: "placement and commission together",
    expect: "reject",
    lines: [L({ placementCents: 1, commissionCents: 1 })],
  },
  {
    name: "quantity zero",
    expect: "reject",
    lines: [L({ quantity: 0, oneTimeCents: 1 })],
  },
  {
    name: "quantity above limit",
    expect: "reject",
    lines: [L({ quantity: 10001, oneTimeCents: 1 })],
  },
  { name: "negative money", expect: "reject", lines: [L({ oneTimeCents: -1 })] },
  {
    name: "no assumption",
    expect: "reject",
    lines: [L({ oneTimeCents: 1, assumptions: [] })],
  },
  {
    name: "months without a monthly amount",
    expect: "reject",
    lines: [L({ oneTimeCents: 1, recurringMonths: 6 })],
  },
  {
    name: "months above 36",
    expect: "reject",
    lines: [L({ recurringMonthlyCents: 1, recurringMonths: 37 })],
  },
  {
    name: "identical lines",
    expect: "reject",
    lines: [L({ oneTimeCents: 5 }), L({ oneTimeCents: 5 })],
  },
  {
    name: "same service, different price is allowed",
    expect: "ok",
    value: 11,
    lines: [L({ oneTimeCents: 5 }), L({ oneTimeCents: 6 })],
  },
  { name: "probability above 1", expect: "reject", probability: 2, lines: [] },
  { name: "close date in the past", expect: "reject", closeInDays: -1, lines: [] },
  {
    name: "21 lines",
    expect: "reject",
    lines: Array.from({ length: 21 }, (_, i) => L({ oneTimeCents: i + 1 })),
  },
  {
    name: "service not in the catalog",
    expect: "reject",
    lines: [L({ serviceId: "made_up", oneTimeCents: 1 })],
    divergence: {
      engine: "reject",
      db: "ok",
      why: "The engine checks its service catalog; the database stores any safe label. The engine's service ids and agency.offerings keys are not the same list yet.",
    },
  },
];

const snake: Record<string, string> = {
  serviceId: "service_key",
  oneTimeCents: "one_time_cents",
  recurringMonthlyCents: "recurring_monthly_cents",
  recurringMonths: "recurring_months",
  placementCents: "placement_cents",
  commissionCents: "commission_cents",
};
const toDb = (l: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(l).map(([k, v]) => [snake[k] ?? k, v]));

function engine(c: Case): { outcome: "ok" | "reject"; value: number | null } {
  const s = emptyState();
  const ctx: Ctx = {
    now: () => new Date(),
    newId: (() => {
      let n = 0;
      return () => `p${++n}`;
    })(),
    actor: "parity",
  };
  applyImport(s, [{ legalName: "P", identifiers: [], facts: [] }], "x", ctx);
  const opp = createOpportunity(
    s,
    { companyId: s.companies[0]!.id, pipeline: "hscs_consulting" },
    ctx,
  );
  const close =
    c.closeInDays === undefined
      ? undefined
      : new Date(Date.now() + c.closeInDays * 86400000).toISOString().slice(0, 10);
  try {
    const v = setOpportunityLines(
      s,
      opp,
      c.lines as never,
      {
        ...(c.probability !== undefined ? { probability: c.probability } : {}),
        ...(close ? { expectedClose: close } : {}),
      },
      ctx,
    );
    return { outcome: "ok", value: v.estimatedCents ?? null };
  } catch {
    return { outcome: "reject", value: null };
  }
}

function database(): Map<string, { outcome: "ok" | "reject"; value: number | null }> {
  const fixtures = readFileSync(FIXTURES, "utf8");
  const blocks = CASES.map((c, i) => {
    const lines = JSON.stringify(c.lines.map(toDb)).replace(/'/g, "''");
    const prob = c.probability === undefined ? "null" : String(c.probability);
    const close =
      c.closeInDays === undefined ? "null" : `current_date + (${c.closeInDays})`;
    return `do $$ declare v bigint; begin
      begin
        v := agency.set_opportunity_lines((select id from agency.opportunities where tenant_id = tests.uid('tenant_a') limit 1), '${lines}'::jsonb, ${prob}, ${close});
        raise notice 'PARITY|${i}|ok|%', coalesce(v::text, 'null');
      exception when others then raise notice 'PARITY|${i}|reject|%', sqlstate;
      end; end $$;`;
  });
  const sql = `begin;
    ${fixtures}
    select tests.seed();
    select tests.login_as(tests.uid('owner_a'));
    select agency.seed_launch_catalog(tests.uid('tenant_a'));
    select tests.logout();
    select tests.login_as(tests.uid('manager_a'));
    select agency.upsert_company(tests.uid('tenant_a'), 'Parity Co', '[{"kind":"dot_number","value":"5550001"}]'::jsonb);
    select tests.logout();
    insert into agency.opportunities (tenant_id, company_id, offering_id, stage)
      select tenant_id, id, (select id from agency.offerings where tenant_id = tests.uid('tenant_a') and key = 'hscs_assessment'), 'discovered'
      from agency.companies where tenant_id = tests.uid('tenant_a') limit 1;
    select tests.login_as(tests.uid('manager_a'));
    ${blocks.join("\n")}
    rollback;`;
  const out = execSync(`${PSQL} 2>&1`, {
    input: sql,
    encoding: "utf8",
    maxBuffer: 20_000_000,
    cwd: new URL("../../../supabase/tests/", import.meta.url).pathname,
  });
  const res = new Map<string, { outcome: "ok" | "reject"; value: number | null }>();
  for (const m of out.matchAll(/PARITY\|(\d+)\|(ok|reject)\|(\S+)/g))
    res.set(m[1]!, {
      outcome: m[2] as "ok" | "reject",
      value: m[2] === "ok" && m[3] !== "null" ? Number(m[3]) : null,
    });
  return res;
}

describe.skipIf(!PSQL)("engine and database agree on opportunity estimates", () => {
  const db: Map<string, { outcome: "ok" | "reject"; value: number | null }> = PSQL
    ? database()
    : new Map();
  CASES.forEach((c, i) => {
    it(c.name, () => {
      const e = engine(c);
      const d = db.get(String(i));
      expect(d, "the database returned no result for this case").toBeDefined();
      if (c.divergence) {
        expect(e.outcome).toBe(c.divergence.engine);
        expect(d!.outcome).toBe(c.divergence.db);
        return;
      }
      expect(e.outcome).toBe(c.expect);
      expect(d!.outcome).toBe(c.expect);
      if (c.expect === "ok") {
        expect(e.value).toBe(c.value);
        expect(d!.value).toBe(c.value);
      }
    });
  });
});
