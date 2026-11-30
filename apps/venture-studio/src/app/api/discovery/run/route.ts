import { NextResponse } from "next/server";
import { parseSource } from "@/lib/discovery-guard";
import { startJob } from "@/lib/discovery-job";
import { requireLocalOwner } from "@/lib/local-owner";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const refused = await requireLocalOwner(req);
  if (refused) return refused;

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
