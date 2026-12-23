/**
 * The repository these records can be exported to is PUBLIC, so anything leaving the console is checked. This catches
 * common secret and contact-detail shapes. It is a safety net, not a guarantee: it cannot recognise a confidential
 * sentence.
 */
const PATTERNS: readonly [string, RegExp][] = [
  ["an API key", /\b(sk-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{30,})/],
  ["a GitHub token", /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/],
  [
    "a payment or webhook key",
    /\b((sk|rk)_(live|test)_[A-Za-z0-9]{10,}|whsec_[A-Za-z0-9]{10,})/,
  ],
  ["a login token", /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ["a private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["a password or PIN", /\b(password|passwd|pin|secret)\b\s*[:=]\s*['"]?[^\s'"]{4,}/i],
  ["an email address", /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/],
  ["a phone number", /\b\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/],
];

export const sensitiveIn = (text: string): string | undefined =>
  PATTERNS.find(([, re]) => re.test(text))?.[0];

/** Refuses the text rather than editing it, so nothing is silently altered. */
export function assertNoSecrets(text: string): void {
  const found = sensitiveIn(text);
  if (found)
    throw new Error(
      `Not saved: the text appears to contain ${found}. Remove it and try again.`,
    );
}
