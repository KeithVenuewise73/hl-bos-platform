/**
 * Format check for a pasted GitHub key (personal access token). PURE.
 * This only rejects things that cannot possibly be a key, before anything is
 * sent anywhere. Whether GitHub accepts it is a separate, real check.
 */
export type TokenFormat = { ok: true; token: string } | { ok: false; reason: string };

export function checkTokenFormat(raw: unknown): TokenFormat {
  if (typeof raw !== "string")
    return { ok: false, reason: "Paste the key into the box first." };
  const token = raw.trim();
  if (token.length === 0)
    return { ok: false, reason: "Paste the key into the box first." };
  if (/\s/.test(token))
    return {
      ok: false,
      reason: "That has spaces or line breaks in it. Copy only the key itself.",
    };
  if (!token.startsWith("github_pat_") && !token.startsWith("ghp_"))
    return {
      ok: false,
      reason:
        "That does not look like a GitHub key. It should start with github_pat_ .",
    };
  if (!/^[A-Za-z0-9_]{20,255}$/.test(token))
    return {
      ok: false,
      reason:
        "That key has unexpected characters or is the wrong length. Copy it again.",
    };
  return { ok: true, token };
}

/** A GitHub username is safe to show: letters, digits and single hyphens only. */
export function safeLogin(v: unknown): string | null {
  return typeof v === "string" && /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(v)
    ? v
    : null;
}
