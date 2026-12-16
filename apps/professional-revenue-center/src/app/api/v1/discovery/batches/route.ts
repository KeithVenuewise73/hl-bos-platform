import { dbConfigured } from "@/lib/db.ts";
import { authenticateCredential } from "@/lib/credential.ts";
import { getPool } from "@/lib/db.ts";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!dbConfigured())
    return Response.json({ error: "persistence_not_configured" }, { status: 503 });
  const a = await authenticateCredential(
    req.headers.get("authorization"),
    "discovery:read_batches",
  );
  if (!a.ok) return Response.json({ error: a.error }, { status: a.status });
  const r = await getPool().query(
    "select id,source,label,accepted,duplicates,rejected,created_at from prc.discovery_batches where workspace_id=$1 order by created_at desc limit 50",
    [a.workspaceId],
  );
  return Response.json({ batches: r.rows });
}
