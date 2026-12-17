# 86 — Compliance readiness matrix and counsel review package

**This is not legal advice and not legal approval.** It organises the 12 items from document 84 so that a qualified attorney can review them quickly. No attorney has been designated. Nothing here lets any message be sent. Every blocking item stays blocking until counsel or the owner, as shown, closes it.

Legend. **Risk**: how bad a mistake would be (H/M/L). **Counsel**: qualified legal review needed. **Tech**: engineering work still needed. **Owner**: whether the owner alone can decide. **Blocks**: what stays blocked until the item is closed (OUTREACH = any real message to a prospect; PRICING = activating a price; PROD = production deployment; DATA = importing a data source).

| #   | Item                                                                                                    | Business activity                                | Jurisdiction (to confirm)           | Risk | Counsel                | Tech      | Owner alone                | Blocks                                   | Status in the build                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------- | ---- | ---------------------- | --------- | -------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | CAN-SPAM: sender identity, honest subject, postal address, working opt-out honoured in 10 business days | Email to prospects (all divisions)               | US federal                          | H    | Yes                    | Partly    | No                         | OUTREACH                                 | Placeholders for address and unsubscribe link are required and checked. The unsubscribe link has no live endpoint.           |
| 2   | State rules on business email and cold outreach                                                         | Email to prospects, New York first               | NY, then each state targeted        | M    | Yes                    | No        | No                         | OUTREACH                                 | Not assessed.                                                                                                                |
| 3   | Phone and text outreach (TCPA, do-not-call)                                                             | Calls or texts to prospects or candidates        | US federal and state                | H    | Yes                    | No        | No                         | OUTREACH (phone/text)                    | Not built. The system is email-draft only.                                                                                   |
| 4   | Use of personal data from public filings and lists                                                      | Importing FMCSA officer names, third-party lists | US federal; state privacy laws      | M    | Yes                    | Partly    | No                         | DATA                                     | Imports keep source and date. No retention or deletion schedule exists yet.                                                  |
| 5   | LinkedIn and job-board terms of service                                                                 | Automated collection of profiles and postings    | Contract / platform terms           | H    | Yes                    | No        | Yes (decide not to scrape) | DATA (LinkedIn, boards)                  | No LinkedIn or job-board collector exists. Imports from them are manual only.                                                |
| 6   | Terms of any AI discovery tool whose exports are imported                                               | Importing AI-generated research                  | Vendor terms                        | M    | Yes                    | No        | Partly                     | DATA (that source)                       | Imports are labelled by source and treated as unverified claims.                                                             |
| 7   | AI-assistance disclosure                                                                                | Messages drafted with AI                         | Channel and state rules             | L    | Yes                    | Small     | Partly                     | OUTREACH                                 | Every message is human-approved. No disclosure line is added.                                                                |
| 8   | Claims review: no savings, safety, guarantee, price or fake-relationship claims                         | All copy                                         | FTC and state advertising law       | H    | Yes (template wording) | Done      | Partly                     | OUTREACH                                 | Drafts are rejected if they carry a price, guarantee, unverified claim or uncleared service. A person still reviews wording. |
| 9   | Driver recruitment: employment advertising, candidate privacy                                           | HSCS Driver Recruitment                          | US federal and state employment law | H    | Yes                    | Partly    | No                         | OUTREACH (candidates), DATA (candidates) | Candidate data is kept out of the commercial pipeline by design (opaque references). Not legally reviewed.                   |
| 10  | Terms and refunds for paid services                                                                     | Selling the assessment and other offers          | State contract and consumer law     | H    | Yes                    | No        | No                         | PRICING                                  | Proposal terms are placeholders. The catalog requires payment terms to approve an offer; it does not supply them.            |
| 11  | Sending-domain health (SPF, DMARC)                                                                      | All email                                        | Technical standard, not law         | M    | No                     | Yes (DNS) | Yes (approve DNS change)   | OUTREACH                                 | DMARC missing on all four domains; SPF missing on two. I may not change DNS without approval.                                |
| 12  | Record retention for opt-outs, consent and history                                                      | Suppression and communication records            | Federal and state                   | M    | Yes                    | Partly    | No                         | OUTREACH, PROD                           | Suppression is permanent in the data model. No retention policy is written.                                                  |

## What blocks what

- **OUTREACH is blocked by** 1, 2, 3 (for phone/text), 7, 8, 9, 11, 12.
- **PRICING is blocked by** 10.
- **PROD is blocked by** 12 and by the deployment prerequisites in document 83.
- **DATA** items (4, 5, 6, 9) block only the named source, not the rest of the system.

## Questions for counsel

1. Does the planned email (a short, human-approved, one-to-one introduction to a business at a published business address) fall under CAN-SPAM commercial message rules, and what exact footer, sender and postal-address wording is required?
2. Which states, beyond New York, add requirements for business-to-business cold email?
3. May we reuse names and addresses published in the FMCSA census for outreach, and what notice or opt-out must accompany first contact?
4. Is it acceptable to import research an AI tool produced, and must messages say they were AI-assisted?
5. What terms, refund wording and limits of liability should the assessment and consulting proposals carry?
6. For driver recruitment: which advertising and screening rules apply, and what must never be stored?
7. What retention period applies to suppression, consent and communication history?

## Review package contents

Hand counsel these files. All are in the repository and nothing in them is a secret.

| File                                                       | What it shows                                                            |
| ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| `docs/architecture/84-outreach-legal-regulatory-review.md` | The original 12 questions.                                               |
| `docs/architecture/86-compliance-readiness-matrix.md`      | This matrix and the questions above.                                     |
| `packages/agency-os/src/draft.ts`                          | The message templates and the rules that reject unsafe wording.          |
| `packages/agency-os/src/workflow.ts`                       | Approval, suppression, unsubscribe, send limits and follow-up rules.     |
| `packages/agency-os/src/ai-assist.ts`                      | How AI is constrained and how outside text is treated as untrusted data. |
| `docs/agency-os/discovery-import-schema.md`                | What is imported and how provenance is kept.                             |
| `supabase/migrations/…0062…0067`                           | The database schema, including privacy hardening (0065).                 |

## Machine-readable

The same matrix is exported as data (`COMPLIANCE_MATRIX` in `packages/agency-os/src/compliance.ts`) and shown on the Settings page, so the blocking status is visible where outreach is controlled.
