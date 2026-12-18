# Email authentication audit and proposed DNS changes

Prepared 2026-12-18. **Nothing in this file has been applied.** All DNS records below were read from public DNS today (Google public resolver). Applying any change needs the owner's approval and access to wherever each domain's DNS is managed, which I do not know and cannot see.

## Domains (confirmed by the owner, 2026-12-18)

`hermanlegacygroup.com`, `hermansupplychainsolutions.com`, `venuewise.net`, `5starsportsmedia.com`.

## Where DNS is managed

All four use **Namecheap** name servers (`dns1.registrar-servers.com`, `dns2.registrar-servers.com`). Records are edited in Namecheap: Domain List, Manage, **Advanced DNS**. (The name servers show where DNS is hosted; they do not prove you control that Namecheap account, so confirm you can log in.)

## What public DNS shows today

| Domain                         | MX (mail provider)         | SPF                                   | DKIM (selector `google`) | DMARC       |
| ------------------------------ | -------------------------- | ------------------------------------- | ------------------------ | ----------- |
| hermanlegacygroup.com          | Google (`smtp.google.com`) | `v=spf1 include:_spf.google.com ~all` | Public key published     | **Missing** |
| hermansupplychainsolutions.com | Google (aspmx, 5 records)  | `v=spf1 include:_spf.google.com ~all` | Public key published     | **Missing** |
| venuewise.net                  | Google (`smtp.google.com`) | **Missing**                           | Public key published     | **Missing** |
| 5starsportsmedia.com           | Google (aspmx, 5 records)  | **Missing**                           | Public key published     | **Missing** |

No other DKIM selectors (selector1, selector2, k1, s1, default) and no MTA-STS records were found on any domain. A published DKIM key does not prove Google is signing mail: that is a switch in Google Workspace Admin, which I cannot see.

## Exact proposed records (NOT applied)

In Namecheap Advanced DNS, "Add new record", TTL Automatic:

| #   | Domain(s)                           | Type | Host     | Value                                                 |
| --- | ----------------------------------- | ---- | -------- | ----------------------------------------------------- |
| 1   | venuewise.net, 5starsportsmedia.com | TXT  | `@`      | `v=spf1 include:_spf.google.com ~all`                 |
| 2   | all four                            | TXT  | `_dmarc` | `v=DMARC1; p=none; rua=mailto:<REPORT MAILBOX>; fo=1` |

Keep the existing `google-site-verification` TXT records. A domain may have only **one** SPF record, so do not add a second one to the two domains that already have it.

## Impact on Google Workspace

- **Record 1 (SPF):** Google Workspace mail is unaffected: Google's servers are what the record authorises. Mail sent as these domains from any _other_ service (newsletter tool, HubSpot, a web form, a payment provider) would be soft-failed by some receivers until that service is added. I cannot see which services send as these domains: please list them.
- **Record 2 (DMARC, `p=none`):** monitoring only. It changes no delivery. It does start daily reports to the mailbox you name, which can be noisy; use a dedicated mailbox. **I need that address.**
- No change to MX, DKIM or any existing record.

## Staged path to enforcement

1. Apply records 1 and 2 above (after your approval and after you list every service that sends mail as these domains).
2. Read the DMARC reports for 2-4 weeks.
3. **Tighten later, only on evidence:** after 2-4 weeks of clean reports, move to `p=quarantine; pct=25`, then 100, then `p=reject`. Each step is its own approval. Moving to quarantine or reject too early is the one way this change can hurt existing email, because legitimate senders not yet in SPF/DKIM would be blocked.
4. **DKIM:** confirm signing is on in Google Workspace Admin for each domain. No DNS change expected.

## Open points

- Confirm you can log in to the Namecheap account that holds the four domains.
- Which other services send as these domains?
- Cold outreach should start from a domain whose reputation you are willing to risk. Consider a separate sending domain rather than the main business domains. This is a business and counsel question.
