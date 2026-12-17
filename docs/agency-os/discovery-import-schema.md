# Discovery import schema (`hlg-discovery-v1`)

One format for every source: HLG Discovery and AI Reviews, the Transportation Operations Brief, HSCS consulting research, HSCS driver recruitment research, the FMCSA census, and any future authorised ChatGPT discovery worker.

No records are shipped with the system. The samples are fictional (`.example` domains, source `SAMPLE_not_real`). No ChatGPT export has been supplied or assumed.

## Ways in

| Way               | How                                                                                                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CSV or JSON       | Paste into the card on the Agency **Today** page. "Check only" validates and saves nothing.                                                                                     |
| Authenticated API | `POST /api/agency/ingest`, header `Authorization: Bearer <token>`. The token is `AGENCY_INGEST_TOKEN` (24+ characters), server side only. Unset means the endpoint answers 503. |

Limits: 1,000 records per import, 5 MB per request.

## Fields

| Field                                                 | Required | Meaning                                                                                                                     |
| ----------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------- |
| `source`                                              | yes      | Where the record came from, for example `FMCSA census`. Kept for every fact.                                                |
| `discovered_at`                                       | yes      | Date the source found it (`YYYY-MM-DD`).                                                                                    |
| `pipeline`                                            | yes      | `hscs_consulting`, `hscs_driver_recruitment` or `herman_legacy_digital`. Professional Revenue Center pipelines are refused. |
| `verification`                                        | yes      | `verified`, `inferred` or `unknown`.                                                                                        |
| `company`                                             | yes      | Legal or trade name.                                                                                                        |
| `website`, `city`, `state`, `dot_number`              | no       | Used to match an existing company so no duplicate is created.                                                               |
| `contact_name`, `contact_title`, `contact_email`      | no       | A decision-maker found by the source.                                                                                       |
| `evidence_area`, `evidence_statement`, `evidence_url` | no       | One finding. CSV uses one row per finding.                                                                                  |

Evidence areas: website, locations, services, fleet, recruiting, vacancies, expansion, announcements, reviews, technology, inefficiencies, decision-makers, competitors, opportunities, trigger.

## Rules the importer enforces

- Everything imported is stored as **inferred**. The source's own claim is kept beside it. A fact becomes **verified** only with an `https` evidence URL and a person's confirmation or the platform's own check.
- An inferred weakness is never shown as a fact.
- A company already on file is matched, not duplicated. Re-importing creates 0 duplicates.
- Each import opens one opportunity per company and pipeline at **Discovered**.
- A contact whose email is on the suppression list is not added.
- Nothing is sent to anyone. Importing starts no outreach.

Samples: `samples/discovery-sample.csv`, `samples/discovery-sample.json`.
