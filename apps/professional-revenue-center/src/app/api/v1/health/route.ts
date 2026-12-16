import { dbConfigured, getPool } from "@/lib/db.ts";

export const dynamic = "force-dynamic";
/** Liveness + database reachability. Exposes no data. */
export async function GET() {
  if (!dbConfigured())
    return Response.json(
      {
        status: "degraded",
        service: "professional-revenue-center",
        database: "not_configured",
      },
      { status: 503 },
    );
  try {
    await getPool().query("select 1");
    return Response.json({
      status: "ok",
      service: "professional-revenue-center",
      database: "ok",
    });
  } catch {
    return Response.json(
      {
        status: "degraded",
        service: "professional-revenue-center",
        database: "unreachable",
      },
      { status: 503 },
    );
  }
}
