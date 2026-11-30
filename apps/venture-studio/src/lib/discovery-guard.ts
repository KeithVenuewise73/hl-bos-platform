/**
 * Safety checks for the "Fetch discovery" button. PURE and unit-tested.
 *
 * The button starts a background job on this computer, so it is allowed ONLY
 * when ALL of these hold:
 *   1. the Studio is in local mode (the passwordless local sign-in, which is
 *      impossible in production), and
 *   2. the viewer is the platform owner, and
 *   3. the request came from the Studio's own page: same origin, JSON.
 * (3) matters because in local mode there is no login, so without it any web
 * page open in the same browser could post to 127.0.0.1 and start the job.
 */
import type { StudioRole } from "./authz";

export type FetchSource = "github" | "npm";

export function canRunDiscovery(viewer: {
  authenticated: boolean;
  role: StudioRole | null;
  dev: boolean;
}): { ok: true } | { ok: false; reason: string } {
  if (!viewer.authenticated || viewer.role === null)
    return { ok: false, reason: "Not signed in." };
  if (!viewer.dev)
    return {
      ok: false,
      reason: "Fetching discovery runs only in the local desktop Studio.",
    };
  if (viewer.role !== "platform_owner")
    return { ok: false, reason: "Only the platform owner can fetch discovery." };
  return { ok: true };
}

export function isSameOriginJson(h: {
  origin: string | null;
  host: string | null;
  contentType: string | null;
}): boolean {
  if (!h.origin || !h.host) return false;
  if (!(h.contentType ?? "").toLowerCase().startsWith("application/json")) return false;
  try {
    return new URL(h.origin).host === h.host;
  } catch {
    return false;
  }
}

export function parseSource(body: unknown): FetchSource | null {
  if (typeof body !== "object" || body === null) return null;
  const s = (body as Record<string, unknown>)["source"];
  return s === "github" || s === "npm" ? s : null;
}

export type JobView =
  | { state: "idle" }
  | {
      state: "running" | "finished" | "failed";
      done: number;
      total: number;
      startedAt: string;
      updatedAt: string;
      error?: string;
    };

/** A "running" job that stopped reporting is interrupted, not still running. */
export const STALE_AFTER_MS = 10 * 60 * 1000;

export function viewOfStatus(
  raw: unknown,
  now: number,
  pidAlive: (pid: number) => boolean,
): JobView {
  if (typeof raw !== "object" || raw === null) return { state: "idle" };
  const r = raw as Record<string, unknown>;
  const state = r["state"];
  if (state !== "running" && state !== "finished" && state !== "failed")
    return { state: "idle" };
  const base = {
    done: Number(r["done"] ?? 0),
    total: Number(r["total"] ?? 0),
    startedAt: typeof r["startedAt"] === "string" ? r["startedAt"] : "",
    updatedAt: typeof r["updatedAt"] === "string" ? r["updatedAt"] : "",
  };
  if (state === "running") {
    const age = now - Date.parse(base.updatedAt);
    const pid = Number(r["pid"] ?? 0);
    if (!(age < STALE_AFTER_MS) || !pidAlive(pid)) {
      return {
        state: "failed",
        ...base,
        error:
          "The fetch stopped before it finished (the computer or the Studio was closed).",
      };
    }
  }
  const error = typeof r["error"] === "string" ? r["error"] : undefined;
  return { state, ...base, ...(error ? { error } : {}) };
}
