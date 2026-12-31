# @hl-bos/revenue-bridge

Connects a Revenue Center prospect export to the existing Presence Scanner and
Instant Site Builder. The Revenue Center stays the system of record; its
prospect ID is the key on everything returned. Nothing is sent or published.

**Not connected to any live Revenue Center.** Tried only on invented records.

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

## Results (out)

`assessments.json`: per prospect ID a status (`assessed`, `not_assessed`,
`duplicate`, `failed`) with a reason, `websiteOpportunity`, `deficiencies`,
`unknowns`, and the scanner's full record (evidence with URL, date and
confidence; score; qualification; suggested services). Per demo:
`demo.html`, `draft.json`, `proposal.md`.

## Running it (engineers)

```
node --experimental-transform-types scripts/revenue-bridge.mts <export> <out-dir> --limit 5
```

Rerun to continue. A changed record is scanned again; `--refresh` rescans all
up to the limit. The limit is 5 by default and 200 at most, with a 2 second
pause between records. Output is refused inside the repository except under
`.data`.

## What the Site needs to do

1. Export prospects in the format above (read only).
2. Store each result against the same prospect ID, without overwriting notes,
   lanes or stages.
3. Scan / Refresh and Build Website Demo buttons need somewhere to run this:
   either the Site calls these packages itself (it must supply a network
   adapter with the same address checks as `presence-scanner/node`) or the
   batch is run from an export and imported back. Which one is possible depends
   on what the Site's hosting allows; that has not been established.

## Limits

- Only the homepage is inspected.
- Records without a Google listing are not verified as operating or as the
  stated business type, even when they pass the qualification gate.
- Demo copy comes from the template writer. Editing, regenerating and approving
  a demo use `site-builder`'s `editDraft` and `approveDraft`; there is no screen
  for them here.
- Duplicate flags on a shared phone number can be two real businesses.
