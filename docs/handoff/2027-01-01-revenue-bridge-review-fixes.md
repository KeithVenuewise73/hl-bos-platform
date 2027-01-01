```
TASK: revenue-bridge review fixes (bridge issue 41 follow-up on PR 217).
TRIGGER: scheduled check. Received 2027-01-01 17:31 UTC.

DONE
- --limit, --demos and --prices are bounds-checked before the export is read, a website fetched or a file written. The library rejects the same bad values.
- A completed assessment is archived whole whenever anything replaces it, including a failed refresh, with no duplicate history entries.
- Worker bundle regenerated.

TESTED
- pnpm check exit 0: 3234 passed, 26 skipped. Invented records only.

NOT DONE
- Nothing deployed, no real website scanned, Worker bundle not run inside Cloudflare by this session.

NEXT
- Independent review of the new PR, which contains PR 217.
```
