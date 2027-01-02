import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { snapshot } from "./bridge-graph.mjs";

test("snapshot includes only committed regular Bridge code", () => {
  const root = mkdtempSync(join(tmpdir(), "hlg-graph-test-"));
  const repo = join(root, "repo");
  const output = join(root, "snapshot");
  try {
    mkdirSync(join(repo, "packages/ace/src"), { recursive: true });
    mkdirSync(join(repo, "scripts"));
    const git = (...args) =>
      execFileSync("git", args, { cwd: repo, stdio: "ignore" });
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
