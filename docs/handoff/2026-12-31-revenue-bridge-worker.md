```
TASK: bridge issue 41 (continues 40). Review fixes and a Worker seam for the Revenue Center.
TRIGGER: GitHub event (issues.opened, issue 41). Received 2026-12-31 20:58 UTC.

DONE
- Ranking and demos use only current, unchanged records; replaced results kept as history.
- Demos and drafts are versioned per scan and written all together.
- Sector names are scored only through a supplied mapping table.
- One-file Worker module (packages/revenue-bridge/worker-bundle) and integration contract (package README).
- Fixed: the existing scanner address check allowed private IPv4 addresses written as IPv6.

NOT DONE
- No screen or button in the Revenue Center; no live demo.
- Worker module not run inside Cloudflare.
- Five-record pilot: 0 of 5 checked. This environment's network settings refuse outside websites.

NEXT
- ChatGPT attaches the module to the owner-private Site and runs the five records there.
- The address-check fix reaches any deployed edge function only on a separately approved deployment.
```
