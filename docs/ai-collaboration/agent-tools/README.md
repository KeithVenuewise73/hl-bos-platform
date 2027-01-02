# Bridge engineering tools

## Scope and provenance

These project skills are intentionally scoped rather than full marketplace plugin installs. They work without new
provider permissions, runtime dependencies or changes to the mailbox. The primary agent operating contract prevails.

- [Ponytail](https://github.com/DietrichGebert/ponytail), `c01848810e995f356b91dfcf5d1d24fa8c5dda67`: minimal-change skill, no executable hooks.
- [Agent Skills](https://github.com/addyosmani/agent-skills), `abeb209c43eb9fff62ab078d48c16d8d11d6257c`: TDD and five-axis review skill, no auto-approval.
- [Graphify](https://github.com/Graphify-Labs/graphify), `6f8b2d1da28a9b53b7282ea2bfdaa90f1032f770`: local-only Bridge snapshot and skill; CLI version 0.9.140.

The Graphify release gate is an engineer-managed isolated installation from the pinned source, with dependency
and vulnerability review before running. Do not install on a routine image automatically. The upstream
`pyproject.toml` identifies the distribution as `graphifyy`. The local wrapper does not install it.
Graphify is licensed Apache-2.0 (earlier portions MIT); none of its source is copied into this repository.

### Release-gate trial, 2027-01-02

Installed in a throwaway environment from the pinned commit, with its locked dependencies installed by hash
(`uv export --frozen`, then `uv pip install --require-hashes`). `pip-audit` reported no known vulnerabilities in
those dependencies. This is not a source audit of Graphify, and its build backend is not pinned. The trial
environment was not kept, so each new machine or session repeats these steps.

With networking removed (`unshare -n`) the wrapper indexed 35 committed files into 346 nodes and 1007 edges.
A traced second run made no IP connections. The sampled edge `gh()` calls `call()` matches `scripts/bridge.mts`.
Calls made from a file's top level, such as `box.claim` in that script, were not seen as call edges in the sample,
so an absent edge proves nothing.

The wrapper accepts no corpus arguments and reads only committed regular TypeScript source from ACE and three
Bridge scripts, never private mailbox contents or dirty/untracked files. It sets the backend to none, disables
Graphify query logging and strips provider credentials from the child environment. Run it only in a network-disabled
sandbox to independently enforce the no-egress requirement. The output is a temporary directory outside the repository;
remove it when finished. Do not upload or commit the graph. The graph does not replace source verification.

## OmniRoute — held

Do not install, enable, redirect requests, add credentials, or change provider configuration. The original
maintainer's repository redirects to [cheaper-inference/OmniRoute](https://github.com/cheaper-inference/OmniRoute). Its own [inference authentication documentation](https://github.com/cheaper-inference/OmniRoute/wiki/Inference-Auth-Posture) distinguishes management login from inference authorization; both must be enabled and tested. A multi-provider gateway can see
source, prompts, responses, keys and routing metadata; it introduces a new trust boundary, fallback behavior,
availability dependency and possible billing. Do not replay subscription OAuth credentials, pool accounts to
evade limits, or assume provider terms authorize proxying. Prefer official API credentials and supported gateway
configuration only after reviewing the actual agreement, retention, encryption, telemetry, credential rotation,
egress allowlist, rate limits, budget caps and audit behavior. Existing independently billed review identities must
remain distinct. No new spend is authorized.

Anthropic's [gateway documentation](https://code.claude.com/docs/en/gateways), [legal documentation](https://code.claude.com/docs/en/legal-and-compliance)
and [API pricing](https://platform.claude.com/docs/en/about-claude/pricing) are the provider reference.
Illustrative Sonnet pricing at $2 per million input and $10 per million output tokens: 1M input plus 200k output
equals $4 before caching, tools, retries, hosting or other fees. This is not a forecast or spending authorization.

## Tests and rollback

- Run `node --test scripts/bridge-graph.selftest.mjs` from the repo; this checks snapshot boundaries on a real
  temporary Git repository without Graphify or network access.
- Before release, run existing CI (format, lint, typecheck, tests, build, secret scan, database and edge tests).
  Confirm both agents discover the scoped skills in fresh sessions and complete a harmless private mailbox round trip.
- Install and verify the pinned Graphify CLI in an isolated, network-disabled environment, run the wrapper, verify
  graph.json and a sample dependency against real source. Confirm no external connections and no tracked artifacts.
- Benchmark identical small engineering tasks with and without the skills. Record input/output tokens and correctness;
  no savings claims until measured.
- Rollback: close the unmerged PR or revert its commit through the normal review process; restart agent sessions.
  Remove only the temporary Graphify output and isolated tool installation if created. No database, provider,
  mailbox, routine or production changes are needed.
