# Email authentication audit and proposed DNS changes

Prepared 2026-12-18. **Nothing in this file has been applied.** All DNS records below were read from public DNS today (Google public resolver). Applying any change needs the owner's approval and access to wherever each domain's DNS is managed, which I do not know and cannot see.

## Which domains

The four domains named in the earlier audits (docs 76-83) are, from the documents' text: `hermanlegacygroup.com`, `hermansupplychainsolutions.com`, `venuewise.net`, `5starsportsmedia.com`. **This list is my reading of those documents. Please confirm it is the right four.**

## What public DNS shows today

| Domain                         | Mail provider (MX)         | SPF                                   | DKIM (selector `google`) | DMARC       |
| ------------------------------ | -------------------------- | ------------------------------------- | ------------------------ | ----------- |
| hermanlegacygroup.com          | Google (`smtp.google.com`) | `v=spf1 include:_spf.google.com ~all` | Public key published     | **Missing** |
| hermansupplychainsolutions.com | Google (aspmx)             | `v=spf1 include:_spf.google.com ~all` | Public key published     | **Missing** |
| venuewise.net                  | Google (`smtp.google.com`) | **Missing**                           | Public key published     | **Missing** |
| 5starsportsmedia.com           | Google (aspmx)             | **Missing**                           | Public key published     | **Missing** |

A published DKIM key does not prove Google is actually signing mail. That is a setting in Google Workspace Admin ("Authenticate email"), which I cannot see. It must be checked there.

## Proposed changes

1. **SPF** for `venuewise.net` and `5starsportsmedia.com`: add one TXT record at the domain root: `v=spf1 include:_spf.google.com ~all`.
   - Impact: Google Workspace mail is unaffected. Mail sent from any other service using these domains (a newsletter tool, HubSpot, a website form, a payment provider) would be soft-failed until that service is added to the record. **Before applying, list every service that sends mail as each domain.** I cannot see this.
2. **DMARC**, all four domains, **monitoring only first**: TXT at `_dmarc.<domain>`: `v=DMARC1; p=none; rua=mailto:<REPORT MAILBOX>; fo=1`
   - Impact: `p=none` changes no delivery. It only produces reports. **I need a mailbox for the reports** (a new one such as dmarc-reports@ the domain is cleaner than a personal inbox).
3. **Tighten later, only on evidence:** after 2-4 weeks of clean reports, move to `p=quarantine; pct=25`, then 100, then `p=reject`. Each step is its own approval. Moving to quarantine or reject too early is the one way this change can hurt existing email, because legitimate senders not yet in SPF/DKIM would be blocked.
4. **DKIM:** confirm signing is on in Google Workspace Admin for each domain. No DNS change expected.

## Open points

- Where is DNS hosted for each domain (registrar, Cloudflare, Google Domains successor)? Needed to apply anything.
- Which other services send as these domains?
- Cold outreach should start from a domain whose reputation you are willing to risk. Consider a separate sending domain rather than the main business domains. This is a business and counsel question.
