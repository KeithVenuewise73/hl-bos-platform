# Discovery ingestion API (v1)

Built and **tested locally** (61 browser/API checks, see README). **Not deployed.** The ChatGPT automation has not been connected and nothing here proves it works end to end: that needs a deployed, HTTPS endpoint and an issued credential.

## Credentials

Owner → Settings → _Discovery credentials_ → Issue. Scoped to **one workspace**; expires (default 90 days); stored only as a SHA-256 hash; shown once. Scopes: `discovery:import` (always) and optionally `discovery:read_batches`. A credential can read nothing else. Keith and Michelle each issue their own: **one credential per person**, so the 8:00 AM reports for each go to the right workspace.

## POST /api/v1/discovery/import

Headers: `Authorization: Bearer prc_live_…`, `Content-Type: application/json`, optional `Idempotency-Key: <≤200 chars>` (same key + same body replays the first result; same key + different body → 422), optional `X-Dry-Run: 1` (preview only, nothing written). Limits: ≤500 records, ≤5 MB, 30 requests/min per credential.

Body: `{"batch":{"source":"chatgpt-prc-discovery","label":"2026-12-17 Keith"},"records":[ … ]}`

Record fields (unknown fields are rejected; omit anything you do not know): `external_source_id`_, `employer`_, `title`_, `category`_ (`ai_expert_contract, expert_network, employment, independent_consulting, driver_recruitment, healthcare_admin, education, virtual_assistance, business_ops_support, other`), `description`, `source_url`, `application_url`, `location`, `work_mode` (remote|hybrid|onsite|unknown), `employment_type` (w2|1099|contract|consulting|commission|unknown), `posted_at`, `deadline`, `comp_min`, `comp_max`, `comp_unit` (hourly|annual|monthly|weekly|per_project|per_consultation|per_placement|commission|unknown), `estimated_hours`, `required_qualifications[]`, `preferred_qualifications[]`, `qualification_gaps[]` (omit if not assessed; `[]` means none found), `required_credentials[]`, `relocation_required`, `new_york_eligible` (yes|no|unknown), `geographic_eligibility`, `verification_status` (default unverified), `priority`, `next_action`, `evidence[{url,note,retrieved_at}]`, `last_verified_at`, `external_status`, `fit_score`. `workspace_id`, if sent, must equal the credential's workspace or the row is rejected. WNY Job Scan rows (`title, employer, location, base, mode, relocation, source, low, high, comp, requirements, gaps, notes`) are accepted as-is and mapped (annual pay, employment, unverified).

Keith example:

```json
{
  "batch": { "source": "chatgpt-prc-discovery", "label": "2026-12-17 Keith" },
  "records": [
    {
      "external_source_id": "mercor-bizops-4471",
      "employer": "Mercor",
      "title": "Business Operations Expert",
      "category": "ai_expert_contract",
      "application_url": "https://example.com/apply",
      "work_mode": "remote",
      "new_york_eligible": "yes",
      "comp_min": 60,
      "comp_max": 90,
      "comp_unit": "hourly",
      "qualification_gaps": [],
      "verification_status": "verified",
      "last_verified_at": "2026-12-17T12:00:00Z",
      "evidence": [
        {
          "url": "https://example.com/job",
          "note": "Posting open, NY listed as eligible"
        }
      ]
    }
  ]
}
```

Michelle example:

```json
{
  "batch": { "source": "chatgpt-prc-discovery", "label": "2026-12-17 Michelle" },
  "records": [
    {
      "external_source_id": "clinic-intake-882",
      "employer": "Example Health Partners",
      "title": "Patient Intake Specialist",
      "category": "healthcare_admin",
      "work_mode": "remote",
      "new_york_eligible": "yes",
      "comp_min": 22,
      "comp_max": 26,
      "comp_unit": "hourly",
      "required_credentials": [],
      "qualification_gaps": []
    }
  ]
}
```

(Placeholders only — never seed real-looking jobs.)

Response `201` (or `422` if nothing accepted and something rejected):

```json
{
  "batch_id": "…",
  "counts": { "accepted": 1, "duplicate": 0, "rejected": 0 },
  "report": []
}
```

`report` lists each non-accepted row: `{"index":0,"status":"rejected","errors":["title: …"]}` or `{"index":1,"status":"duplicate","reason":"external_id|fingerprint|in_batch"}`. Replay: `200 {"replayed":true,"batch_id":"…","counts":{…}}`. Dry run: `200 {"dry_run":true,"counts":{…},"report":[…]}`.

Errors: `400 invalid_json|invalid_request`, `401 missing_or_malformed_credential|invalid_credential` (unknown, expired and revoked are indistinguishable by design), `403 insufficient_scope`, `413 payload_too_large`, `422`, `429 rate_limited` (+`Retry-After`), `503 persistence_not_configured`.

## Duplicate prevention

(1) `external_source_id` unique per workspace; (2) fingerprint of normalised employer + title + work mode + location (a changed location or mode is a different opportunity); (3) request-level `Idempotency-Key`; (4) duplicates inside one batch. Dismissed/closed records still block re-import, so a rejected opportunity is not recommended again.

## Other endpoints

`GET /api/v1/discovery/instructions` (public contract summary), `GET /api/v1/discovery/batches` and `/batches/:id` (needs `discovery:read_batches`; own workspace only), `GET /api/v1/health` (200 when the database answers, else 503).

## Rotation procedure

1. Settings → issue a new credential (label “… rotated”). 2. Put it in the discovery automation. 3. Run a dry run, then a real import; confirm the batch appears under Import → Recent batches. 4. Only then Revoke the old credential. Revocation takes effect on the next request.

## Import verification procedure

Send a dry run (`X-Dry-Run: 1`) with one placeholder record → expect `dry_run:true`, `accepted:1`. Send it for real with an `Idempotency-Key`; repeat it → expect `replayed:true`. Open the workspace → Discover: the record is there, unverified. Revoke the test credential or delete the test record. **Do not call the integration working until this succeeds against the deployed URL.**

Manual JSON/CSV import (Import page) stays available as the fallback and uses the same validation and duplicate checks.
