import "server-only";
import { NextResponse } from "next/server";
import { getViewer } from "./session";
import { canRunDiscovery, isSameOriginJson } from "./discovery-guard";

/**
 * The one gate for every route that changes something on THIS computer
 * (starting a fetch, saving or removing the GitHub key). Allowed only in the
 * local desktop Studio, only for the platform owner, and only from the Studio's
 * own page. Returns a refusal response, or null when the request may go on.
 */
export async function requireLocalOwner(req: Request): Promise<NextResponse | null> {
  const allowed = canRunDiscovery(await getViewer());
  if (!allowed.ok)
    return NextResponse.json({ ok: false, error: allowed.reason }, { status: 403 });
  if (
    !isSameOriginJson({
      origin: req.headers.get("origin"),
      host: req.headers.get("host"),
      contentType: req.headers.get("content-type"),
    })
  )
    return NextResponse.json(
      { ok: false, error: "Refused: this must come from the Studio's own page." },
      { status: 403 },
    );
  return null;
}
