import { dbConfigured, getPool } from "@/lib/db.ts";
import { authenticateCredential } from "@/lib/credential.ts";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!dbConfigured())
    return Response.json({ error: "persistence_not_configured" }, { status: 503 });
  const a = await authenticateCredential(
    req.headers.get("authorization"),
    "discovery:read_batches",
  );
  if (!a.ok) return Response.json({ error: a.error }, { status: a.status });
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id))
    return Response.json({ error: "not_found" }, { status: 404 });
  const r = await getPool().query(
    "select id,source,label,accepted,duplicates,rejected,errors,created_at from prc.discovery_batches where id=$1 and workspace_id=$2",
    [id, a.workspaceId],
  );
  return r.rows[0]
    ? Response.json(r.rows[0])
    : Response.json({ error: "not_found" }, { status: 404 });
}
