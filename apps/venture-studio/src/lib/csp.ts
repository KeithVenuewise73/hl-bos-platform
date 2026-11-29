// ---------------------------------------------------------------------------
// Content-Security-Policy — nonce-based, ONE authoritative source (here).
//
// A static `script-src 'self'` blocks Next.js's own inline bootstrap scripts,
// so the App Router never hydrates and EVERY client component (login, the
// opportunity and notebook forms, the discovery Fetch button) is inert. We mint
// a fresh nonce per request and hand it to Next through the request CSP header,
// which Next reads to nonce its framework scripts; `'strict-dynamic'` then lets
// those trusted scripts load the chunked bundles. The policy stays strict: there
// is NO `script-src 'unsafe-inline'`, and every other directive is unchanged.
// Same fix, and same wording, as apps/herman-legacy-digital/src/middleware.ts.
// ---------------------------------------------------------------------------
export function buildCsp(nonce: string, dev: boolean): string {
  return [
    "default-src 'self'",
    // `next dev` evaluates code for fast refresh; production never gets this.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "connect-src 'self' https://*.supabase.co",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
