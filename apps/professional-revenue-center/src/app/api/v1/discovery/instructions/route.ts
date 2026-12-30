import {
  COMP_UNITS,
  MAX_RECORDS_PER_IMPORT,
  OPPORTUNITY_CATEGORIES,
} from "@hl-bos/prc-core";
export const dynamic = "force-static";
export function GET() {
  return Response.json({
    version: "v1",
    queries: { method: "GET", path: "/api/v1/discovery/queries" },
    import: {
      method: "POST",
      path: "/api/v1/discovery/import",
      auth: "Authorization: Bearer <workspace-scoped credential>",
      headers: {
        "Idempotency-Key":
          "optional, <=200 chars; same key + same body replays the result",
        "X-Dry-Run": "1 to preview without writing",
      },
      max_records: MAX_RECORDS_PER_IMPORT,
    },
    body: {
      batch: { source: "string", label: "string?" },
      records: ["OpportunityRecord | legacy WNY scan row"],
    },
    required_fields: ["external_source_id", "employer", "title", "category"],
    categories: OPPORTUNITY_CATEGORIES,
    comp_units: COMP_UNITS,
    rules: [
      "The workspace is fixed by the credential; a body workspace_id must match or the row is rejected.",
      "Unknown fields are rejected.",
      "Unknown facts must be omitted, never guessed.",
      "Imported records always start unverified. A 'verified' claim is kept as evidence; only the workspace owner can verify.",
    ],
  });
}
