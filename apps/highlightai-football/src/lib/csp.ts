/**
 * The content security policy, built per request.
 *
 * A static `script-src 'self'` blocks Next's inline bootstrap, so the pages
 * render and never become interactive. This app holds video of minors, so the
 * fix is a nonce and not 'unsafe-inline'. Same pattern as apps/barbershop.
 */

/** A fresh nonce. Edge-runtime safe: no Buffer, which does not exist there. */
export function newNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

/**
 * `'strict-dynamic'` means a browser that understands it ignores `'self'` and
 * trusts only the nonced scripts plus whatever those load -- which is exactly
 * how Next loads its chunks. `'self'` stays for older browsers, which ignore
 * `'strict-dynamic'` instead.
 */
export function policy(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    // The player streams clips the app itself serves.
    "media-src 'self' blob:",
    "connect-src 'self' https://*.supabase.co",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
