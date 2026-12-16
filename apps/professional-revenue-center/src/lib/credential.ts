import { hashToken } from "@hl-bos/prc-core";
import { pgIngestStore } from "./store.ts";

/** Resolve a Bearer credential to its workspace, enforcing expiry, revocation and scope. */
export async function authenticateCredential(
  header: string | null,
  scope: string,
): Promise<
  { ok: true; workspaceId: string } | { ok: false; status: 401 | 403; error: string }
> {
  const m = /^Bearer (\S{20,200})$/.exec(header ?? "");
  if (!m) return { ok: false, status: 401, error: "missing_or_malformed_credential" };
  const c = await pgIngestStore.findCredentialByHash(hashToken(m[1]!));
  if (!c || c.revokedAt || c.expiresAt <= new Date())
    return { ok: false, status: 401, error: "invalid_credential" };
  if (!c.scopes.includes(scope))
    return { ok: false, status: 403, error: "insufficient_scope" };
  return { ok: true, workspaceId: c.workspaceId };
}
