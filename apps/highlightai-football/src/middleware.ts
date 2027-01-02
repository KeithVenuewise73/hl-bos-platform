import { NextResponse, type NextRequest } from "next/server";

import { newNonce, policy } from "@/lib/csp";

/**
 * Sets the security policy. Next reads the nonce from the REQUEST header and
 * puts it on every script it emits, so the same policy goes both ways.
 */
export function middleware(req: NextRequest) {
  const csp = policy(newNonce());
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("content-security-policy", csp);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("content-security-policy", csp);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
