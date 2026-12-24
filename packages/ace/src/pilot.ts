import {
  acknowledge,
  assign,
  createTask,
  submitDeliverable,
  submitReview,
} from "./engine.ts";
import { putKnowledge } from "./knowledge.ts";
import { REVIEW_DIMENSIONS, PERSON } from "./types.ts";
import type { AceState, Ctx, Reference, Review, Task } from "./types.ts";

export const PILOT_PR_COMMIT = "1679b7ea9e62408497729a5b526c06260098527a";
export const PILOT_SITE_COMMIT = "c92f003ef48df3c7441e7b4e6ecb462d4be40d40";

export const PILOT_REFS: Reference[] = [
  {
    title: "Storefront listing and release gates (pull request 192, not merged)",
    uri: "packages/catalog/src/storefront.ts",
    commit: PILOT_PR_COMMIT,
  },
  {
    title: "Test-only checkout (pull request 192, not merged)",
    uri: "apps/herman-legacy-digital/src/lib/store/commerce.ts",
    commit: PILOT_PR_COMMIT,
  },
  {
    title: "HomeHuddle public site",
    uri: "https://github.com/KeithVenuewise73/homehuddle",
    commit: PILOT_SITE_COMMIT,
  },
];

/** Written by Claude Code (Anthropic) on 2026-12-23 from the commits above. It was not produced by an API call. */
export const PILOT_EVALUATION = `VERDICT: NOT READY TO SELL. Neither the storefront nor HomeHuddle can take a real customer's money.

CHECKED THIS SESSION
- Pull request 192 at ${PILOT_PR_COMMIT.slice(0, 7)}: its catalog and storefront tests pass here (20 files, 241 tests). Its GitHub checks are green.
- The storefront's only payment provider is a test provider. Purchases are held in memory and disappear on restart. It refuses to run in production mode.
- The customer in that checkout is a random cookie, not a sign-in.
- HomeHuddle public code at ${PILOT_SITE_COMMIT.slice(0, 7)}: two admin pages gate access with a number written into the public page source.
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

FINANCIAL: no estimate is offered. A forecast without sales data would be invented.`;

const notAssessed = (): Review["findings"] =>
  Object.fromEntries(
    REVIEW_DIMENSIONS.map((d) => [
      d,
      { rating: "not_assessed", note: "rehearsal, no reviewer read the work" },
    ]),
  ) as Review["findings"];

export interface Pilot {
  assessment: Task;
  independentReview: Task;
  releaseGates: Task;
}

/**
 * The first collaboration pilot. The evaluation is real work done by Claude; everything spoken for the OpenAI side is
 * a labelled rehearsal. The real independent review is left open for ChatGPT, and the build decision for Keith.
 */
export function runPilot(s: AceState, c: Ctx): Pilot {
  const sim = (provenance: string) => ({ channel: "simulated" as const, provenance });
  const repo = {
    channel: "github_bridge" as const,
    provenance:
      "Written by Claude Code during the 2026-12-23 build session and delivered through the repository. Not a live API call.",
  };
  const rehearsal = sim(
    "Written by the engine in OpenAI's place. ChatGPT did not write or read this.",
  );

  const done = s.tasks.find((t) => t.key === "pilot:assessment");
  if (!done) {
    putKnowledge(
      s,
      PERSON,
      {
        id: "standard:no-invented-results",
        category: "standard",
        title: "No invented results",
        body: "Never report a test, sale, message or AI result that did not happen. Say what was not checked.",
        sources: [{ title: "Operating contract", uri: "CLAUDE.md" }],
        visibility: "public",
      },
      c,
    );
  }

  const assessment =
    done ??
    createTask(
      s,
      PERSON,
      {
        key: "pilot:assessment",
        initiative: "homehuddle-readiness",
        title: "HLG Digital Storefront and HomeHuddle: commercial readiness assessment",
        brief:
          "Can the storefront sell HomeHuddle today? Evaluate from the code, say what was checked and what was not, and list what stands between here and a first paying family.",
        division: "Software Ventures",
        productKey: "home_huddle",
        ownerRole: "cto",
        reviewerRole: "director_qa",
        links: PILOT_REFS,
      },
      c,
    );
  if (!done) {
    assign(s, "chief_of_staff", assessment.id, rehearsal, c);
    acknowledge(
      s,
      assessment.id,
      "Acknowledged. I will assess the storefront and HomeHuddle from the code.",
      repo,
      c,
    );
    submitDeliverable(
      s,
      assessment.id,
      { body: PILOT_EVALUATION, refs: PILOT_REFS },
      repo,
      c,
    );
    submitReview(
      s,
      assessment.id,
      { verdict: "approve", findings: notAssessed() },
      rehearsal,
      c,
    );
  }

  // The real review: a task for the OpenAI side that only a bridge or API reply can complete.
  const existingReview = s.tasks.find((t) => t.key === "pilot:independent-review");
  const independentReview =
    existingReview ??
    createTask(
      s,
      PERSON,
      {
        key: "pilot:independent-review",
        initiative: "homehuddle-readiness",
        title: "Independent review of the HomeHuddle readiness assessment",
        brief: `Review this assessment against the references. Challenge its conclusions and name what it missed. Cover requirements, technical quality, security, financial feasibility, commercial readiness, test evidence and unresolved risks.\n\n${PILOT_EVALUATION}`,
        division: "Software Ventures",
        productKey: "home_huddle",
        ownerRole: "director_qa",
        links: PILOT_REFS,
      },
      c,
    );
  if (!existingReview) assign(s, "chief_of_staff", independentReview.id, rehearsal, c);

  const releaseGates = createTask(
    s,
    { kind: "agent", party: "chief_of_staff" },
    {
      key: "pilot:release-gates",
      initiative: "homehuddle-readiness",
      title: "Build what HomeHuddle needs before it can be sold",
      brief:
        "Secure the admin pages, settle price, founder limit and trial, verify the checkout function, enforce the founder limit, and add a real payment provider and sign-in. Nothing is deployed or charged under this approval.",
      division: "Software Ventures",
      productKey: "home_huddle",
      ownerRole: "vp_engineering",
      reviewerRole: "director_qa",
      needs: ["new_product_build"],
      dependsOn: [assessment.id],
      links: PILOT_REFS,
    },
    c,
  );

  return { assessment, independentReview, releaseGates };
}
