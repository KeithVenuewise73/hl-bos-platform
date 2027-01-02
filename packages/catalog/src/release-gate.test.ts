import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

// The release gate and the drift check against an invented repository and
// invented `supabase migration list` output. No database and no network.
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const dirs: string[] = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

const REF = "x".repeat(20);
const APPLIED = "20260101000000";
const PENDING = "20260102000000";
const RENUMBERED = "20260110000000";
const EXTERNAL = "20260105000000";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const SQL: [string, string][] = [
  [`${APPLIED}_a.sql`, "select 1;"],
  [`${PENDING}_b.sql`, "select 2;"],
];
const SET = sha(SQL.map(([f, s]) => `${f} ${sha(s)}\n`).join(""));

const cleared = {
  projectRef: REF,
  sqlEquivalence: {
    verified: [{ version: APPLIED, sha256: sha("select 1;"), evidence: "#1" }],
  },
  rehearsal: {
    migrationSetSha256: SET,
    liveLedgerSha256: sha(APPLIED),
    liveLedgerRows: 1,
    evidence: "#2",
  },
};

const HEADER = "   LOCAL │ REMOTE │ TIME (UTC)\n  ───────┼────────┼──────\n";
/** The listing the CLI would print: every local file and every live row. */
function table(remote: string[]) {
  const local = [APPLIED, PENDING];
  const rows = [...new Set([...local, ...remote])].sort().map((v) => {
    const l = local.includes(v) ? v : "";
    return `   ${l} │ ${remote.includes(v) ? v : ""} │ t`;
  });
  return `\n${HEADER}${rows.join("\n")}\n`;
}

function repo(opts: {
  remote: string[];
  clearance?: object;
  canonical?: object;
  manifest?: object[];
  listing?: string;
}) {
  const root = mkdtempSync(path.join(tmpdir(), "gate-"));
  dirs.push(root);
  for (const d of ["scripts", ".hlbos", "supabase/migrations"])
    mkdirSync(path.join(root, d), { recursive: true });
  for (const s of ["check-release-gate.mjs", "check-lineage-drift.mjs"])
    cpSync(path.join(ROOT, "scripts", s), path.join(root, "scripts", s));
  for (const [f, s] of SQL) writeFileSync(path.join(root, "supabase/migrations", f), s);
  const write = (f: string, v: unknown) =>
    writeFileSync(path.join(root, f), JSON.stringify(v));
  write(".hlbos/canonical.json", {
    canonicalProjectRef: REF,
    ...opts.canonical,
  });
  write(".hlbos/migration-lineage.json", {
    migrations: opts.manifest ?? [
      { version: APPLIED },
      { version: PENDING, notYetApplied: true },
    ],
  });
  if (opts.clearance) write(".hlbos/release-clearance.json", opts.clearance);
  writeFileSync(path.join(root, "list.txt"), opts.listing ?? table(opts.remote));
  return (script: string) => {
    const r = spawnSync(
      process.execPath,
      [path.join(root, "scripts", script), "--file", path.join(root, "list.txt")],
      { encoding: "utf8" },
    );
    return { status: r.status, out: r.stdout + r.stderr };
  };
}
const gate = (opts: Parameters<typeof repo>[0]) => repo(opts)("check-release-gate.mjs");

describe("database release gate", () => {
  it("opens only when lineage, equivalence and rehearsal all hold", () => {
    const r = gate({ remote: [APPLIED], clearance: cleared });
    expect(r.out).toContain("release gate open");
    expect(r.status).toBe(0);
  });

  it("stays closed when drift has been acknowledged", () => {
    // A name-only renumbering and an external row, both declared.
    const run = repo({
      remote: [RENUMBERED, EXTERNAL],
      canonical: {
        externalLedgerEntries: { entries: [{ version: EXTERNAL }] },
      },
      manifest: [
        { version: APPLIED, productionAppliedVersion: RENUMBERED },
        { version: PENDING, notYetApplied: true },
      ],
      clearance: {
        ...cleared,
        rehearsal: {
          ...cleared.rehearsal,
          liveLedgerSha256: sha(`${EXTERNAL}\n${RENUMBERED}`),
        },
      },
    });
    expect(run("check-lineage-drift.mjs").status).toBe(0);
    const r = run("check-release-gate.mjs");
    expect(r.out).toContain("2 applied version(s) have no repository file");
    expect(r.out).toContain("unresolved for 2 of 2");
    expect(r.status).toBe(1);
  });

  it.each([
    ["there is no clearance file", undefined, "none recorded"],
    [
      "equivalence was never recorded",
      { ...cleared, sqlEquivalence: { verified: [] } },
      "unresolved for 1 of 1",
    ],
    [
      "the file changed after it was compared",
      {
        ...cleared,
        sqlEquivalence: {
          verified: [{ version: APPLIED, sha256: sha("old"), evidence: "#1" }],
        },
      },
      "unresolved for 1 of 1",
    ],
    ["nothing was rehearsed", { ...cleared, rehearsal: null }, "none recorded"],
    [
      "the rehearsal was for other files",
      {
        ...cleared,
        rehearsal: { ...cleared.rehearsal, migrationSetSha256: sha("other") },
      },
      "different set of migration files",
    ],
    [
      "the rehearsal was for another ledger",
      {
        ...cleared,
        rehearsal: { ...cleared.rehearsal, liveLedgerSha256: sha("other") },
      },
      "different live ledger",
    ],
    [
      "the clearance is for another project",
      { ...cleared, projectRef: "y".repeat(20) },
      "not for the canonical project",
    ],
  ])("is closed when %s", (_, clearance, message) => {
    const r = gate({ remote: [APPLIED], ...(clearance && { clearance }) });
    expect(r.out).toContain(message);
    expect(r.status).toBe(1);
  });

  const good = table([APPLIED]);
  it.each([
    ["is empty", "", "header is not"],
    ["is an error message", "failed to connect to postgres\n", "header is not"],
    ["has no header", good.replace(HEADER, ""), "header is not"],
    ["has no separator", good.replace(/ +─+┼.*\n/, ""), "separator is missing"],
    ["has another column", good.replace("REMOTE", "REMOTE │ NAME"), "header is not"],
    ["ends with an error", `${good}connection reset\n`, "not a migration row"],
    [
      "has a garbled live version",
      `${good}          │ 2026011000 │ t\n`,
      "not a migration row",
    ],
    ["has a cut-off row", `${good}          │ ${RENUMBERED}\n`, "not a migration row"],
    [
      "has text beside a live version",
      `${good}          │ ${RENUMBERED} x │ t\n`,
      "not a migration row",
    ],
    [
      "pairs two different versions",
      `${good}   ${EXTERNAL} │ ${RENUMBERED} │ t\n`,
      "not a migration row",
    ],
    [
      "repeats a live version",
      `${good}          │ ${APPLIED} │ t\n`,
      "repeats a version",
    ],
    [
      "has lost its last rows",
      good.slice(0, good.lastIndexOf(`   ${PENDING}`)),
      "LOCAL column is not",
    ],
  ])("is closed when the listing %s", (_, listing, message) => {
    const r = gate({ remote: [APPLIED], clearance: cleared, listing });
    expect(r.out).toContain(message);
    expect(r.status).toBe(1);
  });

  it("is closed when the listing holds fewer rows than the database", () => {
    const r = gate({
      remote: [APPLIED],
      clearance: {
        ...cleared,
        rehearsal: { ...cleared.rehearsal, liveLedgerRows: 2 },
      },
    });
    expect(r.out).toContain("row count does not match");
    expect(r.status).toBe(1);
  });

  it("is closed when the live list cannot be read", () => {
    const r = gate({ remote: [], clearance: cleared });
    expect(r.out).toContain("no applied versions could be read");
    expect(r.status).toBe(1);
  });

  it("is closed in this repository as committed", () => {
    const clearance = JSON.parse(
      readFileSync(path.join(ROOT, ".hlbos/release-clearance.json"), "utf8"),
    ) as { sqlEquivalence: { verified: unknown[] }; rehearsal: unknown };
    expect(clearance.sqlEquivalence.verified).toEqual([]);
    expect(clearance.rehearsal).toBeNull();
  });

  it("runs before the only db push, and cannot be skipped", () => {
    const yml = readFileSync(
      path.join(ROOT, ".github/workflows/db-migrate.yml"),
      "utf8",
    );
    const apply = yml.slice(yml.indexOf("\n  apply:"));
    const at = apply.indexOf("| node scripts/check-release-gate.mjs");
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeLessThan(apply.indexOf("run: supabase db push"));
    expect(yml.match(/run: supabase db push/g)).toHaveLength(1);
    expect(apply).not.toMatch(/continue-on-error|always\(\)/);
  });
});
