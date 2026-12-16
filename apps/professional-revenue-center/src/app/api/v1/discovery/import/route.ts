import { handleImport } from "@hl-bos/prc-core";
import { dbConfigured } from "@/lib/db.ts";
import { pgIngestStore } from "@/lib/store.ts";
import { allow } from "@/lib/ratelimit.ts";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!dbConfigured())
    return Response.json({ error: "persistence_not_configured" }, { status: 503 });
  const auth = req.headers.get("authorization");
  if (
    !allow(
      `import:${auth?.slice(0, 40) ?? req.headers.get("x-forwarded-for") ?? "anon"}`,
      30,
    )
  )
    return Response.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  const text = await req.text();
  if (text.length > 5_000_000)
    return Response.json({ error: "payload_too_large" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const r = await handleImport(pgIngestStore, new Date(), {
    authorization: auth,
    idempotencyKey: req.headers.get("idempotency-key"),
    dryRun: req.headers.get("x-dry-run") === "1",
    body,
  });
  return Response.json(r.body, { status: r.status });
}
