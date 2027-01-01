# ACE hub

The always-on half of the AI Collaboration Engine. **Built and tested locally; not deployed.** No ChatGPT or Claude
client has connected to it yet, and no paid API request has been made.

- `/mcp`: each AI connects with its own key (header `Authorization: Bearer …`, or `/mcp/<key>` for clients without a
  header field). It sees only work for its own roles. It has no tool to approve, spend, or deploy to production.
- `/ceo`: phone-friendly page to approve or reject, answer questions, switch employees on, set the monthly limit,
  press stop, and read the report.
- Worker: every `ACE_CYCLE_MINUTES`, delivers approved work, runs what has an API key inside the limits, has the other
  provider review it, and saves one report a day.

## Deploying (needs Keith's approval)

One Render web service from this repository (not created; see docs/architecture/hosting.md), Dockerfile `apps/ace-hub/Dockerfile`, a persistent volume on `/data`,
HTTPS, one replica. Set `ACE_TOKEN_OPENAI`, `ACE_TOKEN_ANTHROPIC`, `ACE_TOKEN_CEO` (three different random values).
Optional: `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` with `ACE_<VENDOR>_MODEL` and `ACE_<VENDOR>_INPUT_CENTS_PER_MTOK` /
`..._OUTPUT_CENTS_PER_MTOK`. The hub cannot read or deploy any hosting service.

Keys in an address can appear in proxy access logs: turn those off for `/mcp`, and rotate a key if it may have leaked.
