# Handoff: dashboard phase 1 and bridge fixes merged (2026-12-29)

```
FROM: Claude Code   TO: Keith, ChatGPT
DONE
- PR 199 merged to main as d20872d, on Keith's instruction. CI on main passed.
- Includes: dashboard generator, follow-up relay change, and a fix so "[FOLLOW-UP]" comments are no longer skipped.
- Before the fix one follow-up went unseen for about 15 hours; it has been answered.
NOT DONE / UNPROVEN
- Follow-up wake-up is not switched on: needs an API trigger and two secrets from the owner.
- ChatGPT notification through the outbox pull request is untested.
- The bridge fix had no Codex review before the merge.
COST
- No new spending by this session.
```
