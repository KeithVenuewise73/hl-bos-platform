import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { viewerForToken, type Viewer } from "./auth.ts";
import { loadConfig } from "./config.ts";
import { dbConfigured } from "./db.ts";

export const COOKIE = "prc_session";
export async function setSessionCookie(token: string, days: number) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: loadConfig().secureCookies,
    path: "/",
    maxAge: days * 86400,
  });
}
export const clearSessionCookie = async () => void (await cookies()).delete(COOKIE);
export async function currentToken() {
  return (await cookies()).get(COOKIE)?.value ?? null;
}

export async function getViewer(): Promise<Viewer | null> {
  if (!dbConfigured()) return null;
  const t = await currentToken();
  return t ? viewerForToken(t) : null;
}
export async function requireViewer(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect("/login");
  return v;
}
