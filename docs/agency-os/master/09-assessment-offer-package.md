# 09 — $495 HSCS Operations Assessment: delivery template and payment workflow

_2026-12-19. DRAFT for owner approval. Not activated. Not legal terms. Scope, exclusions and refund drafts live in `docs/agency-os/offer-scopes-draft.md` §1; this page adds the delivery template and the payment workflow._

## Manual path (no software, no migration, no AI credential)

1. **Qualify** a warm contact. Confirm they operate trucks and are not on the suppression list.
2. **Offer** by a person, in conversation. Written outreach is blocked in code until a reviewer clears the email items.
3. **Invoice** $495 through an approved method (see below). Work starts only after payment, per the existing rule.
4. **Intake** (short form, DOT number, 30–60 min call).
5. **Deliver** the report within the approved window (draft: 10 business days from payment and complete intake).
6. **Close** with the recommended next step; record the outcome.

## Delivery template (report outline)

1. Cover: client, date, scope, what this is and is not (not legal, regulatory or safety advice; not an audit or certification).
2. Summary: three findings, three ranked opportunities.
3. Findings by area. Each statement is labelled **verified** (client documents or a registry), **inferred** (public sources, with link and date) or **unknown**.
4. Ranked opportunities with an estimated range, never a guarantee.
5. Recommended next step (custom quote).
6. Sources and what we did not examine.

## Payment workflow

| State           | Meaning                      | Who moves it                        |
| --------------- | ---------------------------- | ----------------------------------- |
| quoted          | Offer made                   | person                              |
| invoiced        | Payment request sent         | person                              |
| paid            | Money received and confirmed | person, from the processor's record |
| intake_complete | Form and call done           | person                              |
| delivered       | Report handed over           | person, after review                |
| refunded        | Per approved refund terms    | person                              |

No state is set by an AI employee. A payment is only "paid" when confirmed in the processor's own record, never inferred.

## Stripe

Preferred, **not confirmed**. Unverified: whether Keith already has an account, and how it relates to the repo's `billing-webhook` function and `billing.*` schema (that wiring has not been tested here). Until confirmed, no keys are requested and nothing is created. The manual path above works with any invoice method Keith already uses.

## Open decisions (Keith)

Refund wording; delivery window; whether to ask for internal documents in v1; payment method; a legal reviewer for items 10, 16, 19, 21, 22 (see `07-compliance-by-service.md`).
