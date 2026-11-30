import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { safeLogin } from "./github-token-format";

/**
 * Where the GitHub key lives: the person's own user folder, OUTSIDE the project.
 * That way it can never be committed, and the project updater (which refuses to
 * update a folder with stray files in it) never sees it. Readable by this user
 * only where the operating system supports that (a no-op on Windows, where the
 * user folder is already private to the account).
 */
export interface SavedSignIn {
  token: string;
  login: string | null;
  savedAt: string;
}

export function signInFilePath(home: string = os.homedir()): string {
  return path.join(/*turbopackIgnore: true*/ home, ".hl-bos", "github-signin.json");
}

export function saveSignIn(s: SavedSignIn, home?: string): void {
  const file = signInFilePath(home);
  const dir = path.dirname(file);
  mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true, mode: 0o700 });
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(/*turbopackIgnore: true*/ tmp, JSON.stringify(s), { mode: 0o600 });
  try {
    chmodSync(/*turbopackIgnore: true*/ tmp, 0o600);
  } catch {
    /* not supported on this system; the user folder is private already */
  }
  renameSync(/*turbopackIgnore: true*/ tmp, file);
}

export function readSignIn(home?: string): SavedSignIn | null {
  const file = signInFilePath(home);
  if (!existsSync(/*turbopackIgnore: true*/ file)) return null;
  try {
    const raw: unknown = JSON.parse(
      readFileSync(/*turbopackIgnore: true*/ file, "utf8"),
    );
    if (typeof raw !== "object" || raw === null) return null;
    const r = raw as Record<string, unknown>;
    if (typeof r["token"] !== "string" || r["token"].length === 0) return null;
    return {
      token: r["token"],
      login: safeLogin(r["login"]),
      savedAt: typeof r["savedAt"] === "string" ? r["savedAt"] : "",
    };
  } catch {
    return null; // a half-written or foreign file is "not signed in", never fatal
  }
}

export function deleteSignIn(home?: string): boolean {
  const file = signInFilePath(home);
  if (!existsSync(/*turbopackIgnore: true*/ file)) return false;
  rmSync(/*turbopackIgnore: true*/ file, { force: true });
  return true;
}

/** What the page may be told. NEVER includes the key itself. */
export function publicSignInStatus(home?: string): {
  connected: boolean;
  login: string | null;
  savedAt: string | null;
} {
  const s = readSignIn(home);
  return s
    ? { connected: true, login: s.login, savedAt: s.savedAt || null }
    : { connected: false, login: null, savedAt: null };
}
