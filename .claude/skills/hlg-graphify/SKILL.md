---
name: hlg-graphify
description: Inspect the committed public Bridge code using a local, code-only Graphify snapshot if the reviewed CLI is installed.
---

# HLG Graphify

For dependency discovery around ACE and the GitHub Bridge, run the engineer-only script:

```sh
node scripts/bridge-graph.mjs
```

It builds a temporary snapshot from regular, committed TypeScript files in the narrow Bridge allowlist. It rejects an unexpected Graphify version, disables LLM backends and query logs, and does not inspect the private mailbox or the working tree. Graph artifacts are outside the repository. Use the printed directory for local inspection and remove it when finished. Treat graph relationships as leads, not proof: verify the relevant source.

If Graphify is missing or fails, report that limitation and inspect source directly. Never install an unreviewed package, enable semantic extraction, upload graphs, or change provider credentials to make this work. See docs/ai-collaboration/agent-tools/README.md for the pinned upstream and release gate.
