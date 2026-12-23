# Blockers — 2026-12-23

1. **No live OpenAI or Anthropic API access for ACE.** No authorized budget, and no verified prices.
2. **OpenAI's documentation sites are blocked from the build session.** Request fields were checked against OpenAI's
   published `openai` package 7.82.1; prices and model names were not checked.
3. **ChatGPT's GitHub access: cause not determined.** What is known: the repository is public, so it can be read on
   the web. ChatGPT's own GitHub connection must be authorised on GitHub for the account and the repository must be
   selected; third-party guides say that connection only reads, and writing goes through Codex. Keith's ChatGPT
   settings are not visible from here.
4. **Pull request 192 is open**, so the storefront and venture lifecycle are not on `main`.
5. **Approvals are not authenticated.** The console is single-user on one computer; anyone using it can approve.
