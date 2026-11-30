import { mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkTokenFormat, safeLogin } from "./github-token-format";
import {
  deleteSignIn,
  publicSignInStatus,
  readSignIn,
  saveSignIn,
  signInFilePath,
} from "./github-token-file";
import { verifyToken } from "./github-token-check";

const GOOD = "github_pat_" + "A1b2C3d4E5".repeat(6);

describe("checkTokenFormat", () => {
  it("accepts a well-formed key and trims it", () => {
    expect(checkTokenFormat(`  ${GOOD}\n`)).toEqual({ ok: true, token: GOOD });
    expect(checkTokenFormat("ghp_" + "a".repeat(36)).ok).toBe(true);
  });
  it("refuses things that cannot be a key, with a plain reason", () => {
    for (const bad of [
      undefined,
      null,
      5,
      "",
      "   ",
      "hello",
      "github_pat_short",
      `${GOOD} extra`,
      `${GOOD}\n${GOOD}`,
      "github_pat_" + "x!".repeat(20),
    ]) {
      const r = checkTokenFormat(bad);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.reason.length).toBeGreaterThan(10);
    }
  });
  it("only shows a safe username", () => {
    expect(safeLogin("keith-73")).toBe("keith-73");
    expect(safeLogin("<script>")).toBeNull();
    expect(safeLogin("a".repeat(60))).toBeNull();
    expect(safeLogin(5)).toBeNull();
  });
});

describe("sign-in file", () => {
  const homes: string[] = [];
  const fresh = () => {
    const h = mkdtempSync(path.join(os.tmpdir(), "hlvs-home-"));
    homes.push(h);
    return h;
  };
  afterEach(() =>
    homes.splice(0).forEach((h) => rmSync(h, { recursive: true, force: true })),
  );

  it("saves, reads back, and never puts the key in the public status", () => {
    const home = fresh();
    expect(publicSignInStatus(home)).toEqual({
      connected: false,
      login: null,
      savedAt: null,
    });
    saveSignIn(
      { token: GOOD, login: "keith-73", savedAt: "2026-11-30T00:00:00Z" },
      home,
    );
    expect(readSignIn(home)?.token).toBe(GOOD);
    const pub = publicSignInStatus(home);
    expect(pub).toEqual({
      connected: true,
      login: "keith-73",
      savedAt: "2026-11-30T00:00:00Z",
    });
    expect(JSON.stringify(pub)).not.toContain(GOOD);
  });

  it("lives in the user folder, outside any project, readable by this user only", () => {
    const home = fresh();
    saveSignIn({ token: GOOD, login: null, savedAt: "" }, home);
    expect(signInFilePath(home)).toBe(path.join(home, ".hl-bos", "github-signin.json"));
    if (process.platform !== "win32") {
      expect(statSync(signInFilePath(home)).mode & 0o777).toBe(0o600);
      expect(statSync(path.dirname(signInFilePath(home))).mode & 0o777).toBe(0o700);
    }
  });

  it("signing out deletes it, and a damaged file counts as not signed in", () => {
    const home = fresh();
    saveSignIn({ token: GOOD, login: null, savedAt: "" }, home);
    expect(deleteSignIn(home)).toBe(true);
    expect(readSignIn(home)).toBeNull();
    expect(deleteSignIn(home)).toBe(false);
    saveSignIn({ token: GOOD, login: null, savedAt: "" }, home);
    writeFileSync(signInFilePath(home), "{not json");
    expect(readSignIn(home)).toBeNull();
    expect(publicSignInStatus(home).connected).toBe(false);
  });
});

describe("verifyToken (against a stand-in for GitHub)", () => {
  let server: http.Server;
  let base = "";
  const seen: { path: string; auth: string | undefined }[] = [];
  let mode: "ok" | "401" | "403" | "500" = "ok";

  const start = async () => {
    server = http.createServer((req, res) => {
      seen.push({ path: req.url ?? "", auth: req.headers.authorization });
      if (mode === "401") return void res.writeHead(401).end("{}");
      if (mode === "403") return void res.writeHead(403).end("{}");
      if (mode === "500") return void res.writeHead(500).end("{}");
      res.writeHead(200, { "content-type": "application/json" });
      res.end(req.url === "/user" ? JSON.stringify({ login: "keith-73" }) : "{}");
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  };
  afterEach(() => {
    seen.length = 0;
    mode = "ok";
    server?.close();
  });

  it("accepts a working key, learns the username, and sends the key only as a bearer header", async () => {
    await start();
    const r = await verifyToken(GOOD, fetch, base);
    expect(r).toEqual({ ok: true, login: "keith-73" });
    expect(seen.every((s) => s.auth === `Bearer ${GOOD}`)).toBe(true);
    expect(seen.every((s) => !s.path.includes(GOOD))).toBe(true);
  });
  it("says plainly when GitHub rejects it, is limiting us, or fails", async () => {
    await start();
    mode = "401";
    expect(await verifyToken(GOOD, fetch, base)).toMatchObject({
      ok: false,
      kind: "rejected",
    });
    mode = "403";
    expect(await verifyToken(GOOD, fetch, base)).toMatchObject({
      ok: false,
      kind: "limited",
    });
    mode = "500";
    expect(await verifyToken(GOOD, fetch, base)).toMatchObject({
      ok: false,
      kind: "unreachable",
    });
  });
  it("says plainly when GitHub cannot be reached at all", async () => {
    const r = await verifyToken(
      GOOD,
      () => Promise.reject(new Error("offline")),
      "http://127.0.0.1:1",
    );
    expect(r).toMatchObject({ ok: false, kind: "unreachable" });
  });
});
