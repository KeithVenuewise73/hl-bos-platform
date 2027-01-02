/** Small rules for the sign-in, join and recovery screens. */

/** Only a path on this app; anything else goes home, so a sign-in link cannot lead away. */
export function safeNext(next: string | null): string {
  return next !== null && /^\/(?![/\\])[^\s\\]*$/.test(next) ? next : "/";
}

/** The shape salon_invite_staff returns: <selector>.<verifier>, both hex. */
export function inviteToken(fragment: string): string | null {
  const t = fragment.replace(/^#/, "");
  return /^[0-9a-f]{24}\.[0-9a-f]{64}$/.test(t) ? t : null;
}

export const MIN_PASSWORD = 10;
