import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const scripts = path.resolve(import.meta.dirname, "../../../scripts/local-db");

// psql is a stub that only records how it was called: no database is ever touched.
// Bash scripts, so these are skipped on Windows.
describe.skipIf(process.platform === "win32")("local database scripts", () => {
  let dir: string;
  let log: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "local-db-"));
    log = path.join(dir, "calls");
    const stub = path.join(dir, "psql");
    writeFileSync(
      stub,
      `#!/usr/bin/env bash
echo "$*" >> "${log}"
# Like psql, read piped SQL to the end; exiting early breaks the pipe feeding it.
[[ "$*" == *"-f -"* ]] && cat >/dev/null
[ -n "\${STUB_FAIL:-}" ] && [[ "$*" == *"$STUB_FAIL"* ]] && exit 3
echo "# all 1 tests passed"
`,
    );
    chmodSync(stub, 0o755);
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const run = (script: string, args: string[], env: Record<string, string> = {}) =>
    spawnSync("bash", [path.join(scripts, script), ...args], {
      encoding: "utf8",
      env: {
        PATH: `${dir}:/usr/bin:/bin`,
        HLBOS_LOCAL_DB: "disposable",
        ...env,
      },
    });
  const calls = () => (existsSync(log) ? readFileSync(log, "utf8") : "");

  const refused: [string, string, Record<string, string>][] = [
    ["no opt-in", "hlbos_local", { HLBOS_LOCAL_DB: "" }],
    ["a remote host", "hlbos_local", { PGHOST: "db.example.test" }],
    ["a host list", "hlbos_local", { PGHOST: "/tmp,db.example.test" }],
    ["a service", "hlbos_local", { PGSERVICE: "prod" }],
    ["a service file", "hlbos_local", { PGSERVICEFILE: "/x" }],
    ["a host address", "hlbos_local", { PGHOSTADDR: "203.0.113.1" }],
    ["a URL", "postgresql://db.example.test/hlbos_x", {}],
    ["a connection string", "host=db.example.test", {}],
    ["SQL in the name", "hlbos_x; drop database y", {}],
    ["a system database", "postgres", {}],
  ];

  for (const script of ["reset.sh", "run-tests.sh"]) {
    it.each(refused)(`${script} refuses %s before psql runs`, (_, db, env) => {
      const r = run(script, [db], env);
      expect(r.status).toBe(2);
      expect(r.stderr).toContain("REFUSED");
      expect(calls()).toBe("");
    });
  }

  it("reset.sh rebuilds a quoted local database", () => {
    const r = run("reset.sh", ["hlbos_local"], { PGHOST: "localhost" });
    expect(r.status).toBe(0);
    expect(calls().split("\n")[0]).toContain(
      'drop database if exists "hlbos_local" -c create database "hlbos_local"',
    );
    expect(r.stdout).toContain("hlbos_0078_salon_api");
  });

  it("run-tests.sh runs the selected tests", () => {
    const r = run("run-tests.sh", ["hlbos_local", "76_salon.sql"]);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("PASS 76_salon.sql");
  });

  it("run-tests.sh stops when the shim does not load", () => {
    const r = run("run-tests.sh", ["hlbos_local", "76_salon.sql"], {
      STUB_FAIL: "pgtap_shim",
    });
    expect(r.status).toBe(1);
    expect(r.stdout).not.toContain("PASS");
    expect(calls().trim().split("\n")).toHaveLength(1);
  });

  it.each(["nothing_*.sql", "76_salon.sql missing.sql", " "])(
    "run-tests.sh fails for the selection %j",
    (selection) => {
      const r = run("run-tests.sh", ["hlbos_local", selection]);
      expect(r.status).toBe(1);
      expect(calls()).toBe("");
    },
  );
});
