import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { snapshot } from "./bridge-graph.mjs";

test("snapshot includes only committed regular Bridge code", () => {
  const root = mkdtempSync(join(tmpdir(), "hlg-graph-test-"));
  const repo = join(root, "repo");
  const output = join(root, "snapshot");
  try {
    mkdirSync(join(repo, "packages/ace/src"), { recursive: true });
    mkdirSync(join(repo, "scripts"));
    const git = (...args) => execFileSync("git", args, { cwd: repo, stdio: "ignore" });
    git("init");
    writeFileSync(
      join(repo, "packages/ace/src/engine.ts"),
      "export const committed = true;",
    );
    writeFileSync(join(repo, "packages/ace/src/notes.md"), "sample");
    writeFileSync(join(repo, "scripts/bridge.mts"), "export {};");
    writeFileSync(join(repo, "scripts/unrelated.mts"), "export {};");
    git("add", ".");
    git(
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "-m",
      "fixture",
    );
    writeFileSync(join(repo, "packages/ace/src/engine.ts"), "dirty");
    writeFileSync(join(repo, "packages/ace/src/untracked.ts"), "untracked");
    assert.equal(snapshot(repo, output), 2);
    assert.equal(
      readFileSync(join(output, "packages/ace/src/engine.ts"), "utf8"),
      "export const committed = true;",
    );
    for (const path of [
      "packages/ace/src/notes.md",
      "packages/ace/src/untracked.ts",
      "scripts/unrelated.mts",
    ])
      assert.equal(existsSync(join(output, path)), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// A stand-in for the Graphify CLI, so the wrapper's guards run without installing it.
const STUB = `#!/usr/bin/env node
const fs = require("node:fs");
if (process.argv[2] === "--version") console.log("graphify " + VERSION);
else {
  fs.mkdirSync("graphify-out");
  const leaked = Object.keys(process.env).filter((k) => /KEY|TOKEN|SECRET/.test(k));
  const nodes = leaked.length ? [] : NODES;
  fs.writeFileSync("graphify-out/graph.json", JSON.stringify({ nodes, links: nodes }));
}
`;

function run(version, nodes) {
  const root = mkdtempSync(join(tmpdir(), "hlg-graph-run-"));
  try {
    mkdirSync(join(root, "scripts"));
    writeFileSync(join(root, "scripts/bridge.mts"), "export {};");
    const git = (...args) => execFileSync("git", args, { cwd: root, stdio: "ignore" });
    git("init");
    git("add", "scripts");
    const who = ["-c", "user.name=Fixture", "-c", "user.email=f@example.invalid"];
    git(...who, "commit", "-m", "fixture");
    const stub = STUB.replace("VERSION", JSON.stringify(version));
    writeFileSync(join(root, "graphify"), stub.replace("NODES", nodes), {
      mode: 0o755,
    });
    const script = fileURLToPath(new URL("bridge-graph.mjs", import.meta.url));
    const result = spawnSync(process.execPath, [script], {
      cwd: root,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: root + delimiter + process.env.PATH,
        ANTHROPIC_API_KEY: "fixture-not-a-key",
      },
    });
    const output = /results in (.+)/.exec(result.stdout)?.[1];
    if (output) rmSync(output.trim(), { recursive: true, force: true });
    return result;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// The stub is a shebang script, which Windows cannot start by name.
const posix = { skip: process.platform === "win32" };

test("accepts a filled graph and passes no credentials on", posix, () => {
  assert.equal(run("0.9.140", "[{}]").status, 0);
});

test("rejects an unreviewed Graphify version", posix, () => {
  assert.match(run("0.9.141", "[{}]").stderr, /not the reviewed version/);
});

test("rejects an empty graph", posix, () => {
  assert.match(run("0.9.140", "[]").stderr, /empty graph/);
});
