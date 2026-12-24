/* global process, URL */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { test } from "vitest";

import { main } from "./redeploy.mjs";

const script = fileURLToPath(new URL("./redeploy.mjs", import.meta.url));
const secret = (letter) => letter.repeat(40);
const full = {
  NEXT_PUBLIC_SUPABASE_URL: "https://ref.example.test",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: secret("p"),
  ACE_TOKEN_OPENAI: secret("o"),
  ACE_TOKEN_ANTHROPIC: secret("a"),
  ACE_TOKEN_CEO: secret("c"),
  ACE_HUB_DOMAIN: "https://ace.example.test",
  RECOVERY_COOLIFY_URL: "https://coolify.example.test",
  RECOVERY_COOLIFY_TOKEN: secret("t"),
};

/** A stand-in for the few Coolify endpoints the script uses. */
function fakeCoolify(apps = []) {
  const calls = [];
  const storages = new Map();
  const fetchFn = async (url, init) => {
    const path = url.pathname.replace("/api/v1", "");
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push(`${init.method} ${path}`);
    let out = {};
    if (path === "/servers") out = [{ uuid: "srv" }];
    else if (path === "/projects") out = init.method === "GET" ? [] : { uuid: "prj" };
    else if (path === "/applications") out = apps;
    else if (path === "/applications/public") {
      const app = { uuid: body.name, name: body.name, fqdn: body.domains };
      apps.push(app);
      out = app;
    } else if (path.endsWith("/storages")) {
      const list = storages.get(path) ?? [];
      if (body) storages.set(path, [...list, body]);
      out = { persistent_storages: list };
    }
    return { ok: true, status: 200, json: async () => out };
  };
  return { calls, apps, fetchFn };
}

test("dry run is the default, names what is missing and calls nothing", () => {
  const out = execFileSync(process.execPath, [script], { env: {} }).toString();
  assert.match(out, /^DRY RUN - nothing is sent to Coolify\./);
  assert.match(out, /apps\/herman-legacy-digital\/Dockerfile/);
  assert.match(out, /bti\.hermanlegacygroup\.com/);
  assert.match(out, /BLOCKED {5}ACE_TOKEN_OPENAI is missing/);
});

test("dry run never prints a value and makes no request", async () => {
  const lines = [];
  const noNetwork = () => assert.fail("dry run made a request");
  await main([], full, noNetwork, (l) => lines.push(l));
  const out = lines.join("\n");
  for (const letter of ["p", "o", "a", "c", "t"])
    assert.ok(!out.includes(secret(letter)));
  assert.equal(out.match(/^ {2}ready$/gm)?.length, 3);
});

test("apply creates each app once, and a second run creates nothing", async () => {
  const fake = fakeCoolify();
  const run = () => main(["--apply"], full, fake.fetchFn, () => {});
  await run();
  await run();
  const count = (c) => fake.calls.filter((x) => x === c).length;
  assert.equal(count("POST /applications/public"), 3);
  assert.equal(count("POST /applications/hlg-ace-hub/storages"), 1);
});

test("apply leaves an application it did not create alone", async () => {
  const fake = fakeCoolify([
    { uuid: "old", name: "original", fqdn: "https://bti.hermanlegacygroup.com" },
  ]);
  await main(["--apply", "--only=hl-bti"], full, fake.fetchFn, () => {});
  assert.ok(!fake.calls.some((c) => c.startsWith("PATCH") || c.includes("deploy")));
});

test("apply refuses missing values and plain http", async () => {
  const none = () => assert.fail("made a request");
  await assert.rejects(main(["--apply"], {}, none), /is missing/);
  await assert.rejects(
    main(["--apply"], { ...full, RECOVERY_COOLIFY_URL: "http://203.0.113.9" }, none),
    /https/,
  );
});

test("a malformed token is refused without being printed", async () => {
  const env = { ...full, RECOVERY_COOLIFY_TOKEN: `${secret("t")}\nx` };
  const seen = [];
  await assert.rejects(
    main(
      ["--apply"],
      env,
      async () => assert.fail("called"),
      (m) => seen.push(m),
    ),
    (e) => !e.message.includes(secret("t")),
  );
});

test("an existing http or trailing-slash domain still counts as a clash", async () => {
  const fake = fakeCoolify([
    { uuid: "x", name: "other", fqdn: "http://HermanLegacyDigital.com/" },
  ]);
  const seen = [];
  await main(["--apply", "--only=herman-legacy-digital"], full, fake.fetchFn, (m) =>
    seen.push(m),
  );
  assert.ok(seen.join(" ").includes("skipped"));
  assert.ok(!fake.calls.includes("POST /applications/public"));
});
