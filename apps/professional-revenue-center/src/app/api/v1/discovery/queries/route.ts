import { dbConfigured, getPool } from "@/lib/db.ts";
import { authenticateCredential } from "@/lib/credential.ts";
import { searchPlan } from "@/lib/fit.ts";
import { prefsFor } from "@/lib/scoring-prefs.ts";

export const dynamic = "force-dynamic";

/**
 * What this workspace wants found, for an authorized discovery source to search with.
 * Role families and home region only: no résumé, fact or other personal record.
 * Results come back through POST /api/v1/discovery/import.
 */
export async function GET(req: Request) {
  if (!dbConfigured())
    return Response.json({ error: "persistence_not_configured" }, { status: 503 });
  const a = await authenticateCredential(
    req.headers.get("authorization"),
    "discovery:import",
  );
  if (!a.ok) return Response.json({ error: a.error }, { status: a.status });
  const kind =
    (
      await getPool().query<{ profile_kind: string }>(
        "select profile_kind from prc.workspaces where id=$1",
        [a.workspaceId],
      )
    ).rows[0]?.profile_kind ?? "generic";
  return Response.json({
    families: searchPlan(kind),
    region: prefsFor(kind).homeRegionKeywords,
    results_go_to: "/api/v1/discovery/import",
  });
}
