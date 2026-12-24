# Test results — 2026-12-23

Run in the Linux build container, on the final code.

```
pnpm format:check     All matched files use Prettier code style!
pnpm lint             clean
pnpm typecheck        Tasks: 34 successful, 34 total
pnpm test             Test Files 251 passed | 2 skipped (253); Tests 3049 passed | 24 skipped (3073)
  packages/ace        Tests 21 passed
  console ace.test    Tests 4 passed
control-center build  succeeded, /ace included
secret and pin checks OK
```

Browser check against the built console (Chromium), all passed: pilot loads; simulated messages are labelled; one
decision waiting; history survives reload; emergency stop shows and refuses a reply; reply recorded after resume;
approve; assign; home page links the screen; no sideways scrolling at 390 px; no page errors.

Also run for the pilot: pull request 192 at `1679b7e`, `packages/catalog` and `apps/herman-legacy-digital`:
20 files, 241 tests passed.

Not run: pgTAP (no database change), Windows, any live AI call, the live HomeHuddle site or database. No
independent review of the ACE code has happened.

## 2026-12-23, hub and employees

- `npx vitest run`: 255 files (2 skipped), 3058 passed and 24 skipped before the 5 worker tests were added.
- `packages/ace`: 26 passed. `apps/ace-hub`: 6 passed.
- `pnpm typecheck`: 35 of 35. `npx eslint .` and `npx prettier --check .`: clean.
- Container built from `apps/ace-hub/Dockerfile` (with the build session's proxy certificate added), ran as user
  `node`, answered `/health`, refused a request with no key, and kept its record across a restart.
- Browser: hub CEO page at phone size and console `/ace`, all checks passed.
- Not done: any connection from real ChatGPT or Claude, any paid request, any call to Coolify.

## 2026-12-24, delegation of authority

`packages/ace` and `apps/ace-hub`: 37 passed. Typecheck 35 of 35, eslint and prettier clean. One older test was
changed on purpose: failing work now goes to the other provider before it is blocked.
