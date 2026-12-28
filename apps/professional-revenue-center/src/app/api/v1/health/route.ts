import { dbConfigured, describeDbFailure, pingDb } from "@/lib/db.ts";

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
    await pingDb();
    return Response.json({
      status: "ok",
      service: "professional-revenue-center",
      database: "ok",
    });
  } catch (e) {
    console.error("database health check failed:", describeDbFailure(e));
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
