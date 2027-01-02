#!/usr/bin/env node
// HARD RELEASE GATE — the last check before `supabase db push`.
//
// The drift check asks "does production match what the registry declares?", so
// declaring (acknowledging) a difference turns it green. This gate asks whether
// an apply is safe, and reads none of those declarations. All three must hold:
//
//   1. live lineage: every applied version on the remote is the version of a
//      file in supabase/migrations. A renumbered or "external" row stays unknown.
//   2. SQL equivalence: every applied version has a record that the SQL
//      production ran was compared with that file's current content.
//   3. schema rehearsal: these exact files were rehearsed against a copy of the
//      schema at this exact ledger.
//
// 2 and 3 are recorded in .hlbos/release-clearance.json. Evidence there is a
// pointer (for example an issue number), never ledger rows or SQL: this
// repository is public. See docs/runbooks/release-gate.md.
//
//   supabase migration list | node scripts/check-release-gate.mjs
//   node scripts/check-release-gate.mjs --file <saved migration list>

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const json = (p) => JSON.parse(readFileSync(path.join(ROOT, p), "utf8"));
const sha256 = (s) => createHash("sha256").update(s).digest("hex");

const fileArg = process.argv.indexOf("--file");
const input = readFileSync(fileArg !== -1 ? process.argv[fileArg + 1] : 0, "utf8");

// The listing must be exactly the expected table. A line that is not understood
// is a problem, never skipped: a skipped line could be a live migration.
const malformed = [];
const remote = new Set();
const local = new Set();
const lines = input
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l !== "");
const cells = (l) => l.split(/[│|]/).map((c) => c.trim());
if (
  cells(lines[0] ?? "")
    .join(",")
    .toUpperCase() !== "LOCAL,REMOTE,TIME (UTC)"
)
  malformed.push("the header is not LOCAL, REMOTE, TIME (UTC)");
if (!/^[-─]+[┼|+][-─]+[┼|+][-─]+$/.test(lines[1] ?? ""))
  malformed.push("the header separator is missing");
for (const [i, line] of lines.slice(2).entries()) {
  const c = cells(line);
  const ok =
    c.length === 3 &&
    [c[0], c[1]].every((v) => v === "" || /^\d{14}$/.test(v)) &&
    (c[0] !== "" || c[1] !== "") &&
    (c[0] === "" || c[1] === "" || c[0] === c[1]);
  // The line itself is not echoed: these logs are public.
  if (!ok) {
    malformed.push(`row ${i + 1} is not a migration row`);
    continue;
  }
  for (const [set, v] of [
    [local, c[0]],
    [remote, c[1]],
  ]) {
    if (v === "") continue;
    if (set.has(v)) malformed.push(`row ${i + 1} repeats a version`);
    set.add(v);
  }
}

const canonical = json(".hlbos/canonical.json");
let clearance = {};
try {
  clearance = json(".hlbos/release-clearance.json");
} catch {
  // A missing or unreadable clearance clears nothing.
}

const dir = path.join(ROOT, "supabase/migrations");
const files = new Map(); // version -> { filename, sha256 }
const problems = malformed.map((m) => `migration list: ${m}`);
for (const filename of readdirSync(dir).sort()) {
  if (!filename.endsWith(".sql")) continue;
  const version = filename.slice(0, 14);
  if (files.has(version)) problems.push(`two migration files share version ${version}`);
  files.set(version, {
    filename,
    sha256: sha256(readFileSync(path.join(dir, filename))),
  });
}
const migrationSetSha256 = sha256(
  [...files.values()].map((f) => `${f.filename} ${f.sha256}\n`).join(""),
);
const liveLedgerSha256 = sha256([...remote].sort().join("\n"));

const text = (s) => typeof s === "string" && s.trim() !== "";

if (remote.size === 0) problems.push("live lineage: no applied versions could be read");
// `migration list` names every local file, so a cut-off or filtered listing
// does not match the directory.
if (local.size !== files.size || [...files.keys()].some((v) => !local.has(v)))
  problems.push("migration list: LOCAL column is not the repository's files");
if (clearance.projectRef !== canonical.canonicalProjectRef)
  problems.push("clearance is not for the canonical project");

const unknown = [...remote].filter((v) => !files.has(v));
if (unknown.length)
  problems.push(
    `live lineage: ${unknown.length} applied version(s) have no repository file`,
  );

const verified = new Map(
  (clearance.sqlEquivalence?.verified ?? []).map((e) => [e.version, e]),
);
const unresolved = [...remote].filter((v) => {
  const e = verified.get(v);
  return !(e && text(e.evidence) && e.sha256 === files.get(v)?.sha256);
});
if (unresolved.length)
  problems.push(
    `SQL equivalence: unresolved for ${unresolved.length} of ${remote.size} applied version(s)`,
  );

const r = clearance.rehearsal;
if (!r || !text(r.evidence)) problems.push("schema rehearsal: none recorded");
else {
  if (r.migrationSetSha256 !== migrationSetSha256)
    problems.push("schema rehearsal: was for a different set of migration files");
  if (r.liveLedgerSha256 !== liveLedgerSha256)
    problems.push("schema rehearsal: was for a different live ledger");
  // Counted in the database, not from this listing.
  if (r.liveLedgerRows !== remote.size)
    problems.push("schema rehearsal: ledger row count does not match");
}

if (problems.length) {
  console.error(`\nRelease gate CLOSED (${problems.length}). Nothing may be applied:`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  console.error(`\n  migrationSetSha256 ${migrationSetSha256}`);
  console.error(`  liveLedgerSha256   ${liveLedgerSha256}`);
  process.exit(1);
}
console.log(
  `OK: release gate open (${remote.size} applied versions verified, rehearsal current).`,
);
