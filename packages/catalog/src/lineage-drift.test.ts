import { spawnSync } from "node:child_process";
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

// scripts/check-lineage-drift.mjs against an invented registry and invented
// `supabase migration list` output. No database and no network.
const SCRIPT = fileURLToPath(
  new URL("../../../scripts/check-lineage-drift.mjs", import.meta.url),
);
const dirs: string[] = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

const OWN = "20260101000000";
const HELD = "20260102000000";
const RENUMBERED = "20260103000000";
const RENUMBERED_REMOTE = "20260110000000";
const SIDE = "20260104000000";
const EXTERNAL = "20260105000000";

function run(remote: string[], canonical: object = {}) {
  const root = mkdtempSync(path.join(tmpdir(), "drift-"));
  dirs.push(root);
  mkdirSync(path.join(root, "scripts"));
  mkdirSync(path.join(root, ".hlbos"));
  cpSync(SCRIPT, path.join(root, "scripts/check-lineage-drift.mjs"));
  writeFileSync(
    path.join(root, ".hlbos/canonical.json"),
    JSON.stringify({
      canonicalProjectRef: "x".repeat(20),
      productionSideLineage: { entries: [{ filename: `${SIDE}_side.sql` }] },
      externalLedgerEntries: { entries: [{ version: EXTERNAL, name: "other" }] },
      ...canonical,
    }),
  );
  writeFileSync(
    path.join(root, ".hlbos/migration-lineage.json"),
    JSON.stringify({
      migrations: [
        { version: OWN },
        { version: HELD, notYetApplied: true },
        { version: RENUMBERED, productionAppliedVersion: RENUMBERED_REMOTE },
      ],
    }),
  );
  writeFileSync(
    path.join(root, "list.txt"),
    remote.map((v) => `   ${v} │ ${v} │ applied`).join("\n"),
  );
  const r = spawnSync(
    process.execPath,
    [
      path.join(root, "scripts/check-lineage-drift.mjs"),
      "--file",
      path.join(root, "list.txt"),
    ],
    { encoding: "utf8" },
  );
  return { status: r.status, out: r.stdout + r.stderr };
}

const GOOD = [OWN, RENUMBERED_REMOTE, SIDE, EXTERNAL];

describe("migration drift check", () => {
  it("accepts side-lineage, renumbered and declared external rows", () => {
    const r = run(GOOD);
    expect(r.out).toContain("OK:");
    expect(r.status).toBe(0);
  });
  it.each([
    [
      "a missing side-lineage migration",
      GOOD.filter((v) => v !== SIDE),
      `${SIDE} is NOT`,
    ],
    [
      "a missing external row",
      GOOD.filter((v) => v !== EXTERNAL),
      `${EXTERNAL} is NOT`,
    ],
    ["an undeclared row", [...GOOD, "20260199000000"], "UNKNOWN"],
    ["a held-back migration that got applied", [...GOOD, HELD], "IS applied"],
  ])("fails on %s", (_, remote, message) => {
    const r = run(remote);
    expect(r.out).toContain(message);
    expect(r.status).toBe(1);
  });
  it("reads the real registry's side lineage as expected-applied", () => {
    const canonical = JSON.parse(
      readFileSync(new URL("../../../.hlbos/canonical.json", import.meta.url), "utf8"),
    ) as { productionSideLineage: { entries: { filename: string }[] } };
    expect(canonical.productionSideLineage.entries.length).toBeGreaterThan(0);
    for (const e of canonical.productionSideLineage.entries)
      expect(e.filename).toMatch(/^\d{14}_/);
  });
});
