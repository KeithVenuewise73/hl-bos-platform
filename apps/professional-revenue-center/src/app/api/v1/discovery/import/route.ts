export const dynamic = "force-dynamic";
/**
 * The ingestion logic (auth, scope, expiry, idempotency, duplicates, validation) is
 * implemented and tested in @hl-bos/prc-core (handleImport). The Supabase-backed store
 * is NOT built, so this endpoint refuses honestly rather than pretending to import.
 */
export function POST() {
  return Response.json(
    {
      error: "persistence_not_configured",
      detail: "The PRC database is not connected; nothing was imported.",
    },
    { status: 503 },
  );
}
