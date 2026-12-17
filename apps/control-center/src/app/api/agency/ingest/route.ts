import { ingestApi } from "@/lib/agency-revenue";
import { FileAgencyRepository } from "@/lib/agency-store";
import { ingestToken } from "@/lib/agency-runtime";

export const dynamic = "force-dynamic";

/**
 * Authenticated discovery ingestion (schema hlg-discovery-v1, JSON body). The console listens on this computer only, so
 * this is for local workers such as a ChatGPT discovery export script. It refuses everything until a token is saved
 * as AGENCY_INGEST_TOKEN in .env.local (24 characters or more), and sends nothing to anyone.
 */
export async function POST(req: Request): Promise<Response> {
  const r = await ingestApi(
    new FileAgencyRepository(),
    req.headers.get("authorization"),
    await ingestToken(),
    await req.text(),
  );
  return Response.json(r.body, { status: r.status });
}
