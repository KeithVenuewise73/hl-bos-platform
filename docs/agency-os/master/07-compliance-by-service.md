# 07 — Compliance by service

_2026-12-19. Source of truth: `packages/agency-os/src/compliance.ts` (`ITEM_SCOPES`, `SERVICE_SCOPES`). Tested in `compliance.test.ts`._

No legal reviewer is appointed. Nothing is cleared. This page says **which open items block which service**, so that an unresolved question in one area (New York employment-agency licensing) does not hold up unrelated work.

## What is enforced in code today

- **Email outreach is gated.** `prepareForSending` and `markSent` refuse until `settings.legalCleared` contains items 1, 2, 4, 7, 8, 11, 12 and 18. The refusal names the open items and says no reviewer has been appointed. Before this change nothing in code stopped sending; only restraint did.
- Recruitment items (9, 13) are deliberately **not** in the email gate.
- Each service has its own readiness (`serviceReadiness`). Readiness is advisory for selling: it tells the console what is open; it does not itself block development.

## Items by service (items not listed for a service do not apply to it)

| Service                                   | Items to clear before selling it |
| ----------------------------------------- | -------------------------------- |
| HSCS Operations Assessment $495           | 10, 16, 19, 21, 22               |
| Driver recruitment                        | 9, 10, 13, 16, 20, 22            |
| Basic hosting $49                         | 10, 14, 16, 20                   |
| Managed digital presence $199             | 10, 14, 16, 20                   |
| Website $995                              | 10, 15, 16, 20                   |
| Consulting / custom AI / Venuewise custom | 10, 16, 17, 20                   |
| Email outreach (any service)              | 1, 2, 4, 7, 8, 11, 12, 18        |

(`serviceReadiness`). Readiness is advisory for selling: it tells the console what is open; it does not itself block development.

## Items by service (items not listed for a service do not apply to it)

| Service                                   | Items that must be cleared before selling it                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------ |
| HSCS Operations Assessment $495           | 10 (terms), 16 (tax), 19 (assessment wording), 21 (online payment), 22 (intake form) |
| Driver recruitment                        | 9, 13 plus the paid-service items (10, 16, 21)                                       |
| Basic hosting $49                         | 10, 14, 16, 21                                                                       |
| Website $995                              | 10, 15, 16, 21                                                                       |
| Managed digital presence $199             | hosting + website items                                                              |
| Consulting / custom AI / Venuewise custom | 10, 16, 17, 20 (custom quote and contracts)                                          |
| Email outreach (any service)              | 1, 2, 4, 7, 8, 11, 12, 18                                                            |

(`serviceReadiness` computes the exact lists; the test pins the assessment list to 10, 16, 19, 21, 22.)

## Consequence

The shortest path to revenue, the $495 assessment, is **not** waiting on New York employment-agency licensing. It needs a reviewer for five items, plus a payment method.

## Questions for counsel (when one is appointed)

1. Is the assessment's wording ("assessment", findings, any compliance language) safe for a transportation-safety audience, and does it avoid implying regulatory advice?
2. Does a recruiter-commission model for driver placement require a New York employment-agency licence, and does employer-paid pricing change the answer?
3. What consent and unsubscribe wording does cold B2B email need for the four sending domains?

None of these is answered here. This is not legal advice.
