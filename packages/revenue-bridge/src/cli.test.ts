import { execFile } from "node:child_process";
import { access, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  WEAK_CONTRACTOR_HTML,
  fakeEgress,
} from "../../presence-scanner/src/test-helpers.ts";
import { runCli } from "./cli.ts";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
let root = "";
let input = "";

// Invented businesses only.
beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), "revenue-cli-"));
  input = path.join(root, "export.csv");
  await writeFile(
    input,
    "id,name,vertical,website,phone\na,No Site Electric,contractor,none,716-555-0105\nb,No Site Roofing,contractor,none,716-555-0106\n",
  );
});
afterAll(() => rm(root, { recursive: true }));

function run(out: string, ...options: string[]) {
  const egress = fakeEgress({ "x.example": { body: WEAK_CONTRACTOR_HTML } });
  let made = 0;
  return {
    egress,
    made: () => made,
    done: runCli([input, out, ...options], {
      egress: () => {
        made++;
        return egress;
      },
      repo,
      delayMs: 0,
    }),
  };
}
const exists = (p: string) =>
  access(p).then(
    () => true,
    () => false,
  );

describe("revenue-bridge command", () => {
  it.each([
    "--demos=oops",
    "--demos=Infinity",
    "--demos=1.5",
    "--demos=-1",
    "--demos=101",
    "--demos=",
    "--limit=oops",
    "--limit=Infinity",
    "--limit=1.5",
    "--limit=0",
    "--limit=201",
    "--limit=1e2",
    "--prices=1,2",
    "--prices=1,2,Infinity",
    "--prices=1,2,0",
    "--prices=1,2,1000001",
    "--prices=",
    "--refresh-before=oops",
    "--refresh-before=",
  ])("refuses %s with no scan and no write", async (option) => {
    const out = path.join(root, "refused");
    const attempt = run(out, option);
    await expect(attempt.done).rejects.toThrow(RangeError);
    expect([attempt.made(), attempt.egress.fetched]).toEqual([0, []]);
    expect(await exists(out)).toBe(false);
  });

  it("builds no demo for 0 and one for 1", async () => {
    const none = path.join(root, "none");
    expect(await run(none, "--demos=0").done).toMatchObject({ demosBuiltThisRun: 0 });
    expect((await readdir(none)).sort()).toEqual(["assessments.json", "history.json"]);
    const one = path.join(root, "one");
    expect(await run(one, "--demos=1").done).toMatchObject({ demosBuiltThisRun: 1 });
    expect(await readdir(one)).toHaveLength(3);
  });

  it("exits non-zero from the real script and writes nothing", async () => {
    const out = path.join(root, "script");
    await expect(
      promisify(execFile)(process.execPath, [
        "--experimental-transform-types",
        path.join(repo, "scripts/revenue-bridge.mts"),
        input,
        out,
        "--demos",
        "oops",
      ]),
    ).rejects.toMatchObject({ stderr: expect.stringContaining("--demos must be") });
    expect(await exists(out)).toBe(false);
  }, 30_000);
});
