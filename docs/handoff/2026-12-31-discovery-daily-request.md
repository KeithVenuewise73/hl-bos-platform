# Handoff: discovery sync accepts the daily task's import request (2026-12-31)

```
WHAT CHANGED
- The sync client accepts the daily discovery task's import request as it is and delivers it as one lane.
- A single lane needs no workspace id (the app does not show owners theirs). Two or more still require one each.
- The script now exits 1 when the server refuses any record.

TESTED
- Unit: repo 3211 passed, 26 skipped, 1 failed; the failure was in the new change, was fixed, and
  packages/ace then passed 104 of 104. Typecheck, lint, format pass.
- Against the real Revenue Center app (deployed commit bd1d404) on a local database, invented records:
  preview wrote nothing; commit added 2; replay added nothing; a bad record was refused (exit 1);
  a wrong credential got 401.

NOT DONE
- Nothing delivers automatically yet. No credential issued, nothing sent to production, nothing deployed.
- The app's local demo script still creates a second demo account; it lives on the app's release branch.

OVERLAP
- Contains #214, #213 and #207. Merge this one only.
```
