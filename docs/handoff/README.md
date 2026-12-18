# Herman Legacy Group — AI Collaboration Protocol

Effective 2026-12-18. Applies to all Herman Legacy Group development projects unless Keith directs otherwise.

## Roles

| Who          | Role                                                                                                |
| ------------ | --------------------------------------------------------------------------------------------------- |
| Keith Herman | CEO, product owner, final decision-maker                                                            |
| ChatGPT      | Strategy, business intelligence, research, product specification, independent implementation review |
| Claude Code  | Software engineering, architecture, development, testing, implementation                            |

## Mandatory task completion report

At the end of every meaningful task, milestone or implementation session, Claude Code gives Keith:

1. A standalone report in **one Markdown code block**, ready to paste into ChatGPT.
2. A dated copy in this directory: `docs/handoff/YYYY-MM-DD-<short-topic>.md`.

Use `TEMPLATE.md` for the structure (17 required sections).

### Rules for reports

- Separate **proposed / coded / tested / deployed / verified in production**. Never call something complete without evidence.
- Paste real test results; do not paraphrase a result you did not see.
- No passwords, API keys, tokens or confidential customer information.
- End with one status: **Complete, Partially Complete, Blocked or Proposed**.

## When ChatGPT responds

Claude Code reviews its recommendations against the actual codebase, names disagreements and technical concerns, and folds only Keith-approved decisions into the implementation plan.

## Hard limits

No overwriting working functionality, no production database changes, no deployments, no unauthorized external actions. These sit alongside the rules in the root `CLAUDE.md`, which still apply.
