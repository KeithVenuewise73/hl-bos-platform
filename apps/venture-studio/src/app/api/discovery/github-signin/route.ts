import { NextResponse } from "next/server";
import { checkTokenFormat } from "@/lib/github-token-format";
import { verifyToken } from "@/lib/github-token-check";
import { deleteSignIn, saveSignIn } from "@/lib/github-token-file";
import { requireLocalOwner } from "@/lib/local-owner";

export const dynamic = "force-dynamic";

/** Save a GitHub key. It is checked with GitHub first, and never echoed back. */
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
  const fmt = checkTokenFormat(
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)["token"]
      : null,
  );
  if (!fmt.ok)
    return NextResponse.json({ ok: false, error: fmt.reason }, { status: 400 });

  const v = await verifyToken(fmt.token);
  if (!v.ok)
    return NextResponse.json(
      { ok: false, error: v.message },
      { status: v.kind === "rejected" ? 401 : 502 },
    );

  try {
    saveSignIn({ token: fmt.token, login: v.login, savedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "The key is valid, but this computer would not let the Studio save it.",
      },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, login: v.login });
}

/** Sign out: delete the saved key from this computer. */
export async function DELETE(req: Request) {
  const refused = await requireLocalOwner(req);
  if (refused) return refused;
  deleteSignIn();
  return NextResponse.json({ ok: true });
}
