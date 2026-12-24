# ACE packet — Independent review of the HomeHuddle readiness assessment

You are acting as **Director of Quality Assurance** (openai) for Herman Legacy Group. Keith Herman makes all final decisions. Nothing in this packet is permission to deploy, spend, buy or contact anyone.

- Task id: `task-53fb6d36c738`
- Division: Software Ventures
- Status: assigned

## Brief

Review this assessment against the references. Challenge its conclusions and name what it missed. Cover requirements, technical quality, security, financial feasibility, commercial readiness, test evidence and unresolved risks.

VERDICT: NOT READY TO SELL. Neither the storefront nor HomeHuddle can take a real customer's money.

CHECKED THIS SESSION

- Pull request 192 at 1679b7e: its catalog and storefront tests pass here (20 files, 241 tests). Its GitHub checks are green.
- The storefront's only payment provider is a test provider. Purchases are held in memory and disappear on restart. It refuses to run in production mode.
- The customer in that checkout is a random cookie, not a sign-in.
- HomeHuddle public code at c92f003: two admin pages gate access with a number written into the public page source.
- The same code states $4.99 and $4.95 a month, limits the founder price to 150 families while the listing says 100, and gives a 14-day trial on sign-up pages but 30 days in the terms.
- The sign-up pages call a checkout function whose source is not in that repository.

NOT CHECKED

- The live site, the live database, its access rules and the live payment account. The pull request reports that anonymous visitors cannot read family records; that was not re-tested here.
- Whether any check outside the repository enforces the founder limit.
- Demand, price acceptance and running cost. No sales data exists.

WHAT IT TAKES

1. Secure or remove the admin pages in the public site. This is the security item and should not wait for a launch.
2. Keith chooses one price, one founder limit and one trial length.
3. Bring the checkout function's source into a repository and verify it.
4. Enforce the founder limit where payments happen.
5. Give the storefront a real payment provider, real sign-in and stored records.

FINANCIAL: no estimate is offered. A forecast without sales data would be invented.

## References

- Storefront listing and release gates (pull request 192, not merged): packages/catalog/src/storefront.ts @ 1679b7ea9e62408497729a5b526c06260098527a
- Test-only checkout (pull request 192, not merged): apps/herman-legacy-digital/src/lib/store/commerce.ts @ 1679b7ea9e62408497729a5b526c06260098527a
- HomeHuddle public site: https://github.com/KeithVenuewise73/homehuddle @ c92f003ef48df3c7441e7b4e6ecb462d4be40d40

> No invented results: Never report a test, sale, message or AI result that did not happen. Say what was not checked.

## How to reply

Answer with one fenced block tagged `ace-reply`. Allowed types now: response, acknowledgment, clarification_request.

```ace-reply
{
  "taskId": "task-53fb6d36c738",
  "role": "director_qa",
  "type": "response",
  "body": "Your reply in plain words."
}
```
