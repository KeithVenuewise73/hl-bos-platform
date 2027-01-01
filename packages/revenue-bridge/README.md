# @hl-bos/revenue-bridge

Connects a Revenue Center prospect export to the existing Presence Scanner and
Instant Site Builder. The Revenue Center stays the system of record; its
prospect ID is the key on everything returned. Nothing is sent or published.

This repository's tests use invented records only. It does not establish what
any live Revenue Center Site runs; that is tracked outside this repository.

## Export format (in)

`{"records": [...]}`, a bare JSON array, or CSV with a header row.

| Field                               | Required | Notes                                                                                                                  |
| ----------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------- |
| `id`                                | yes      | The Revenue Center's prospect ID                                                                                       |
| `name`                              | yes      | Business name                                                                                                          |
| `vertical`                          | to score | `contractor`, `salon_barber`, `restaurant_bar`, `trainer_coach`, `youth_sports`, `professional_services`, or the label |
| `website`                           | no       | Blank = unknown. `none` = known to have no website                                                                     |
| `phone`, `email`, `address`, `town` | no       |                                                                                                                        |

Notes, lanes and stages stay in the Revenue Center and are not needed here.

An export that uses the Revenue Center's own sector names adds a `sector` field
per record and a top-level `"sectors": {"<sector>": "<vertical>"}` table. A
sector missing from the table is not scored; nothing is guessed.

## Results (out)

`assessments.json`: per prospect ID a status (`assessed`, `not_assessed`,
`duplicate`, `failed`) with a reason, `websiteOpportunity`, `deficiencies`,
`unknowns`, and the scanner's full record (evidence with URL, date and
confidence; score; qualification; suggested services). Per demo:
`demo.html`, `draft.json`, `proposal.md`.

Only records in the current export, unchanged since their scan, are counted and
ranked; `pending` counts the rest. Every completed assessment
that is replaced, including by a failed refresh, is kept whole in
`history.json`.
Demo files are under `<id>/v-<date>-<hash>/`, written all together and never
rewritten. Every assessment says `scope: "homepage_only"`: it does not establish
anything about the business's technology, CRM or other pages.

## Running it (engineers)

```
node --experimental-transform-types scripts/revenue-bridge.mts <export> <out-dir> --limit 5
```

Rerun to continue. A changed record is scanned again. `--refresh-before <ISO
time>` rescans whatever was assessed before then; rerun with the same time to
continue. `--limit` is 5 by default, 1 to 200; `--demos` is 1 by default, 0 to
100; `--prices` is three figures above 0. Anything else is refused before a
website is fetched or a file written. There is a 2 second pause between
records. Output is refused inside the repository except under
`.data`.

## Inside the Site's Worker

`worker-bundle/revenue-processing.js` is one ES module with no Node imports,
built from `src/worker.ts` (`pnpm --filter @hl-bos/revenue-bridge build:worker`;
rebuild it after changing the source). Run on Node with a stand-in network only;
**not yet run in a Cloudflare Worker.**

```js
import { createWorkerEgress, processRecord } from "./revenue-processing.js";

const result = await processRecord(
  { record: { id, name, vertical, website, phone, town } }, // or sector + sectors
  {
    egress: createWorkerEgress({ fetch: (url, init) => fetch(url, init) }),
    now: () => new Date(),
    newId: () => crypto.randomUUID(),
    actor: "revenue-center",
  },
);
```

`result` (contract `hlg.revenue-processing.v1`): `prospectId`, `version`,
`assessment`, `demo` (`{ html, draft }` or `null`), `demoRefused`, `proposal`
(unsent text or `null`). A record without an ID or name throws `BadRequestError`.

The Site must:

1. Call it only from a signed-in owner route (a POST, same origin). The module
   has no sign-in of its own.
2. Read the record from its own database by ID; do not accept a website address
   from the browser.
3. Store each result in a new table or column keyed by `prospectId` and
   `version`. Do not overwrite notes, lanes, stages or earlier versions.
4. Show `demo.html` in a sandboxed frame (`<iframe sandbox srcdoc>`). Show
   `proposal` as editable text with no send button.
5. Process one prospect per request, and pace any batch.
6. Give the Worker no VPC or private service binding (see `src/worker.ts`).

The address checks run before every request and redirect hop. A Worker cannot
pin the address it connects to; the Node adapter can.

## Limits

- Only the homepage is inspected.
- Records without a Google listing are not verified as operating or as the
  stated business type, even when they pass the qualification gate.
- Demo copy comes from the template writer. Editing, regenerating and approving
  a demo use `site-builder`'s `editDraft` and `approveDraft`; there is no screen
  for them here.
- Duplicate flags on a shared phone number can be two real businesses.
