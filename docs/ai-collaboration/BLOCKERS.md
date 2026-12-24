# Blockers — 2026-12-24

0. **Update 2026-12-24: the server is unreachable and may have been deleted; recovery is being discussed with DigitalOcean. See docs/handoff/2026-12-24-recovery.md.**
1. **The hub is not deployed**, so no AI is connected to it. Coolify answers 502 on every path, and the
   DigitalOcean connector answers 401, so the server cannot be inspected from the build session.
2. **No live OpenAI or Anthropic API access for ACE.** No authorized budget, and no verified prices.
3. **OpenAI's documentation sites are blocked from the build session.** Request fields were checked against OpenAI's
   published `openai` package 7.82.1; prices and model names were not checked.
4. **ChatGPT's GitHub access: cause not determined.** What is known: the repository is public, so it can be read on
   the web. ChatGPT's own GitHub connection must be authorised on GitHub for the account and the repository must be
   selected; third-party guides say that connection only reads, and writing goes through Codex. Keith's ChatGPT
   settings are not visible from here.
5. **Pull request 192 is open**, so the storefront and venture lifecycle are not on `main`.
6. **Console approvals are not authenticated** (single user, one computer). The hub's CEO page does require a key.
7. **Unverified:** whether ChatGPT on Keith's plan can use write tools from a custom connector, and whether either
   app's scheduled tasks can use it without a confirmation click. Only a real connection will settle it.
