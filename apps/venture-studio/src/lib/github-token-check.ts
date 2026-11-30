import { safeLogin } from "./github-token-format";

export const GITHUB_API = "https://api.github.com";

export function githubHeaders(token: string): Record<string, string> {
  return {
    accept: "application/vnd.github+json",
    authorization: `Bearer ${token}`,
    "x-github-api-version": "2022-11-28",
    "user-agent": "hl-venture-studio",
  };
}

export type VerifyResult =
  | { ok: true; login: string | null }
  | { ok: false; kind: "rejected" | "limited" | "unreachable"; message: string };

/**
 * Ask GitHub whether it accepts this key. The fetch is injected so this is
 * testable without the network. The key is only ever sent to GitHub's own API.
 */
export async function verifyToken(
  token: string,
  fetchFn: typeof fetch = fetch,
  base: string = GITHUB_API,
): Promise<VerifyResult> {
  let res: Response;
  try {
    res = await fetchFn(`${base}/rate_limit`, {
      headers: githubHeaders(token),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return {
      ok: false,
      kind: "unreachable",
      message:
        "Could not reach GitHub from this computer. Check the internet and try again.",
    };
  }
  if (res.status === 401)
    return {
      ok: false,
      kind: "rejected",
      message:
        "GitHub did not accept that key. It may have been copied wrongly, or it has expired or been deleted.",
    };
  if (res.status === 403 || res.status === 429)
    return {
      ok: false,
      kind: "limited",
      message: "GitHub is asking us to slow down. Wait a minute and try again.",
    };
  if (!res.ok)
    return {
      ok: false,
      kind: "unreachable",
      message: `GitHub answered with an unexpected error (${res.status}). Try again later.`,
    };

  // The key works. Who it belongs to is nice to show, but never required.
  let login: string | null = null;
  try {
    const u = await fetchFn(`${base}/user`, {
      headers: githubHeaders(token),
      signal: AbortSignal.timeout(15_000),
    });
    if (u.ok) {
      const body = (await u.json()) as Record<string, unknown>;
      login = safeLogin(body["login"]);
    }
  } catch {
    /* showing the name is optional */
  }
  return { ok: true, login };
}
