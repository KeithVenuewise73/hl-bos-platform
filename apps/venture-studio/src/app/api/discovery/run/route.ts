import { NextResponse } from "next/server";
import { getViewer } from "@/lib/session";
import { canRunDiscovery, isSameOriginJson, parseSource } from "@/lib/discovery-guard";
import { startJob } from "@/lib/discovery-job";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const viewer = await getViewer();
  const allowed = canRunDiscovery(viewer);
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed request." },
      { status: 400 },
    );
  }
  const source = parseSource(body);
  if (!source)
    return NextResponse.json({ ok: false, error: "Unknown source." }, { status: 400 });

  const r = startJob(source);
  return NextResponse.json(r, { status: r.ok ? 202 : 409 });
}
