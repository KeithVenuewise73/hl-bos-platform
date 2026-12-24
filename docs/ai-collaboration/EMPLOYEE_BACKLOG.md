# AI employee backlog — 2026-12-23

One framework (`packages/ace/src/employees.ts`): mission, author role, a reviewer from the other provider, and
scheduled or on-request workflows. All draft and analyse only, matching `docs/architecture/91-ai-employees-design.md`
(start supervised; no sending, spending or deploying). "Agency role" is the existing design a position extends.

| Id         | Position                      | Agency role reused         | State                      | Next step                                                          |
| ---------- | ----------------------------- | -------------------------- | -------------------------- | ------------------------------------------------------------------ |
| HLG-AI-001 | Business Development Manager  | sales_marketing            | On; daily brief in console | Load prospects into the Agency; connect an AI; first reviewed plan |
| HLG-AI-002 | Technology Operations Manager | none                       | Configured, scheduled      | Feed it hub and Coolify status                                     |
| HLG-AI-003 | Recruitment Manager           | none                       | Configured, scheduled      | Audit the HSCS recruitment project before feeding it data          |
| HLG-AI-004 | Digital Marketing Manager     | sales_marketing            | Configured, scheduled      | Choose the first brand                                             |
| HLG-AI-005 | Software Development Manager  | development_engineer       | Configured, scheduled      | Connect repository work to assignments                             |
| HLG-AI-006 | Business Intelligence Analyst | research_development       | Configured, scheduled      | Define which data it may read                                      |
| HLG-AI-007 | Chief of Staff                | chief_of_staff             | Configured, scheduled      | Daily priorities from the ACE record                               |
| HLG-AI-008 | Financial Analyst             | none                       | Configured, scheduled      | Cost review from the AI usage record                               |
| HLG-AI-009 | Quality Assurance Manager     | quality_compliance         | Configured, scheduled      | Release gate fed by CI results                                     |
| HLG-AI-010 | Customer Success Manager      | client_success_revenue_ops | Configured, scheduled      | HomeHuddle onboarding draft                                        |

All ten are switched on (2026-12-24). Scheduled work runs on the hub once deployed; 003 and 009 have on-request
work only. 001, 004 and 010 are worked first as revenue work. "Configured" means the definition and workflows exist and are tested. It does not mean an AI has done the work.
The hub does not yet read Agency, finance or customer data, so employees only see company knowledge and their brief.
