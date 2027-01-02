---
name: hlg-ponytail
description: Apply Ponytail's minimal-change approach to HL-BOS engineering without bypassing the operating contract.
---

# HLG Ponytail

Derived from [Ponytail](https://github.com/DietrichGebert/ponytail/tree/c01848810e995f356b91dfcf5d1d24fa8c5dda67), MIT. Use the project operating contract in CLAUDE.md and AGENTS.md first.

- Inspect existing code, callers, tests, fixtures and configuration before changing anything.
- Prefer existing shared capabilities, then platform primitives, then existing dependencies. Add only the code needed to meet every acceptance criterion.
- Preserve validation, security, accessibility, data-loss prevention, error handling and all required tests. Never reduce the scope of a requested deliverable to save tokens.
- Reproduce bugs before correcting the root cause. Check affected callers and regression tests.
- Report actual verification, skipped checks and remaining risks. Do not invoke Ponytail's hooks, session import, task-to-PR workflow or auto-merge behavior.

This is a scoped, adapted instruction skill, not the full upstream plugin. See the upstream license in docs/ai-collaboration/agent-tools/ponytail-LICENSE.txt.
