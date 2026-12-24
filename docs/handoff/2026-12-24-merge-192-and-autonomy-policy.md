# Merge of pull request 192 and the standing autonomy policy (2026-12-24)

## Done

- PR 192 reviewed against current main and squash-merged as 8f59498 on Keith's conditional authorization.
- Fixed before merge: a reject or defer after approval now stops an unreleased build.
- Skipped tests (26): 23 database tests passed locally, 2 Windows-only, 1 needs a sample image.
- Built: standing autonomy policy (extends the existing delegation rules), activity log on the AI Command Center, AI
  steps linked to venture records, more time for one slow Windows test.

## Verified

Lint, typecheck (36/36), 3148 tests passed and 26 skipped, console build, and the venture link in a running console.

## Not verified or not done

- On main, JerseySort on Windows failed once on a 5 s test limit; the re-run ended in `startup_failure`.
- Git pushes were refused from about 13:35 UTC until Keith verified the GitHub account email. The work is now in pull
  request 197, which Keith asked to have merged.
- The policy change was Keith's to merge. No product build was started: none is approved.

## Open risks

`main` has no branch protection switched on. The review was not by the other AI provider. Migration 0070 is unapplied.
