---
name: hlg-agent-skills
description: Apply Addy Osmani's test-driven development and multi-axis review to HL-BOS changes.
---

# HLG Agent Skills

Adapted from [Addy Osmani Agent Skills](https://github.com/addyosmani/agent-skills/tree/abeb209c43eb9fff62ab078d48c16d8d11d6257c), MIT, particularly test-driven-development and code-review-and-quality.

1. Read CLAUDE.md and AGENTS.md; identify the affected module, requirements, existing test framework and CI policy.
2. For behavior changes, first reproduce the missing behavior with a failing focused test. Make the smallest complete change and prove that test passes. Verify edge cases and regression coverage.
3. Refactor only if needed; run the relevant tests again. Use the repository's own pnpm and CI commands, not guessed commands.
4. Review correctness, readability, architecture, security and performance. Verify evidence against the exact commit under review. Identify concrete defects and distinguish pre-existing issues from regressions.
5. Record Tests and Rollback in the handoff. The other provider reviews safeguarded changes; Keith retains approval authority. Do not merge, deploy, widen access or spend on the strength of a skill's advice.

This is a scoped adaptation, not installation of the full plugin or its autonomous build commands. Upstream license: docs/ai-collaboration/agent-tools/addy-LICENSE.txt.
