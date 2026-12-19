# 91 — AI employees: design and build order

Date: 2026-12-18. Status: **Proposed.** Approved in principle by the owner on 2026-12-18 (seven roles, human-supervised first, auditable workflows, $50/month cap). **No agent runtime exists yet.** This document says what will be built and in what order, reusing what is already in the repository.

## Principle

An AI employee is a **role with a job description, a set of tools, a budget, a log and an approval boundary**, not a chat window. It must do real work (write records, produce files, open pull requests) and every outward or irreversible step passes through a person.

## What already exists and will be reused (no new parallel system)

| Need                          | Reuse                                                                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| One door for AI calls         | `ai-gateway` edge function, `_shared/ai/*` (Anthropic provider, redaction, retry, structured output)                           |
| Run log, prompts, guardrails  | `ai.runs`, `ai.prompts`, `ai.prompt_versions`, `ai.guardrails`, `ai.budgets` (schema exists, unapplied to Core's `agency` use) |
| Task queue and approval inbox | `workflows.instances`, `workflows.tasks`, `workflows.approvals`                                                                |
| Events                        | `events.outbox` / `events.emit()`                                                                                              |
| Permissions and audit         | `identity.has_permission()`, `audit.emit()`                                                                                    |
| Agency data and rules         | `packages/agency-os` (scoring, drafting gates, suppression, catalog, pipeline)                                                 |
| Spend control (new today)     | `runAi` now takes an `agent` name, records cost per agent, warns at 80% and stops at the $50/month ceiling                     |
| Development and QA            | HLVS Software Factory specs, Control Center, CI                                                                                |

## The seven roles

| Order | Role                           | Real work it does (not just advice)                                                                                                                                                  | Existing parts it drives                                        |
| ----- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| 1     | Research and Development       | Finds and enriches prospects from compliant sources (FMCSA public census first), writes dossiers with verified/inferred/unknown labels, builds the HSCS assessment research criteria | presence-scanner, discovery import, Venture Studio, research.ts |
| 2     | Solutions Architect            | Turns a dossier into a recommended offer, produces the assessment report and proposal documents (DOCX/PDF), drafts scopes                                                            | services/catalog, proposal.ts, BTI engine, document writers     |
| 3     | Sales and Marketing            | Drafts outreach and follow-ups, runs **simulated** outreach campaigns, produces marketing content drafts                                                                             | draft.ts, workflow.ts, site-builder demos                       |
| 4     | Development Engineer           | Writes code and tests through the Software Factory path, opens pull requests. A person merges                                                                                        | Factory specs, Claude Code sessions, CI                         |
| 5     | Quality and Compliance         | Runs the claims gate, suppression and legal-checklist checks on every output before it reaches the approval inbox; reviews pull requests and test results                            | compliance.ts, CI, translate.ts                                 |
| 6     | Client Success and Revenue Ops | Intake handling, delivery tracking, invoice and payment records, renewals, revenue reconciliation                                                                                    | pipeline.ts revenue entries, billing schema                     |
| 7     | Chief of Staff                 | Daily brief for the owner, approval inbox triage, budget and blocker reporting, handoff reports for ChatGPT                                                                          | dashboard.ts, handoff docs                                      |

Roles 1-3 are built first, in the order the owner set. 4-7 follow, with Quality and Compliance built early enough to gate the output of 1-3.

## Autonomy ladder

| Level | Meaning                                                                    | Who approves moving a role up                            |
| ----- | -------------------------------------------------------------------------- | -------------------------------------------------------- |
| L0    | Suggests only                                                              | n/a                                                      |
| L1    | Does the work and queues it; **a person approves each item**               | Starting level for every role                            |
| L2    | Acts inside internal systems without approval (records, drafts, documents) | Owner, after evidence of consistently approved L1 output |
| L3    | Scheduled autonomous runs for low-risk internal tasks                      | Owner, after tested, audited L2 runs                     |

**No level ever lets an agent send an external message, collect or move money, sign or publish, merge or deploy, apply a migration, or exceed its budget.** Those stay with a person and are enforced by permission checks, not by instructions to the agent (doc 61).

## Build order (each step proven by running it)

1. **Runtime foundation:** agent registry, task queue on `workflows.*`, run log on `ai.runs`, approval inbox in the console, per-agent budget enforcement. Spend attribution and the $50 ceiling are built today.
2. **Research and Development employee (L1):** real FMCSA-based prospect research into the Agency data, with provenance.
3. **Solutions Architect (L1):** assessment report and proposal generation.
4. **Sales and Marketing (L1):** drafts and simulated outreach into the approval inbox.
5. Quality and Compliance, then Development Engineer, Client Success, Chief of Staff.

## Not decided

- Where the runtime runs while the console is local-only: a deployed platform app is needed before anything runs on a schedule (needs the hosting decision and hosted rehearsal).
- Live AI use: approved up to $50/month, but still needs the Anthropic key to be granted and token prices set in Settings. **Nothing calls a live AI service today.**
