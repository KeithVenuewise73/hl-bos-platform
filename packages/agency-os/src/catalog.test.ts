import { describe, expect, it } from "vitest";

import {
  LAUNCH_OFFERS,
  advertisable,
  applyImport,
  approveOffer,
  approveProposal,
  buildProposal,
  createOpportunity,
  editOffer,
  emptyState,
  offers,
  priceApproved,
  revokeOffer,
  type Ctx,
} from "./index.ts";

let n = 0;
const ctx = (): Ctx => ({
  now: () => new Date("2026-12-17T12:00:00Z"),
  newId: () => `k${++n}`,
  actor: "keith",
});

describe("launch catalog review", () => {
  it("starts with every launch offer provisional and none advertisable", () => {
    const s = emptyState();
    expect(offers(s)).toHaveLength(7);
    expect(offers(s).every((o) => o.status === "provisional")).toBe(true);
    expect(LAUNCH_OFFERS.every((o) => !advertisable(s, o.serviceId))).toBe(true);
    expect(offers(s).find((o) => o.id === "hscs_assessment")!.paymentTerms).toMatch(
      /before the assessment starts/,
    );
  });

  it("refuses approval until every price and the payment terms are set", () => {
    const s = emptyState();
    expect(() => approveOffer(s, "website_standard", "keith", ctx())).toThrow(
      /payment terms/,
    );
    editOffer(
      s,
      "website_standard",
      {
        components: [{ id: "setup", amountCents: 99_500 }],
        paymentTerms: "50% to start, 50% on launch",
      },
      ctx(),
    );
    approveOffer(s, "website_standard", "keith", ctx());
    expect(priceApproved(s, "website_hosting")).toBe(true);
    expect(offers(s).find((o) => o.id === "website_standard")).toMatchObject({
      status: "approved",
      approvedBy: "keith",
    });
  });

  it("any edit withdraws an approval, revoking works, and approving never makes a service advertisable", () => {
    const s = emptyState();
    approveOffer(s, "hscs_assessment", "keith", ctx());
    expect(priceApproved(s, "hscs_assessment")).toBe(true);
    expect(advertisable(s, "hscs_assessment")).toBe(false);
    editOffer(
      s,
      "hscs_assessment",
      {
        components: [{ id: "fee", amountCents: 59_500 }],
        paymentTerms: "Payable in full before the assessment starts.",
      },
      ctx(),
    );
    expect(priceApproved(s, "hscs_assessment")).toBe(false);
    approveOffer(s, "hscs_assessment", "keith", ctx());
    revokeOffer(s, "hscs_assessment", ctx());
    expect(priceApproved(s, "hscs_assessment")).toBe(false);
    expect(() =>
      editOffer(
        s,
        "hscs_assessment",
        { components: [{ id: "fee", amountCents: -1 }], paymentTerms: "x" },
        ctx(),
      ),
    ).toThrow(/cents above zero/);
    expect(() => approveOffer(s, "nope", "keith", ctx())).toThrow(/Unknown offer/);
  });

  it("lets a proposal for an approved offer be approved, and still blocks one for an unapproved offer", () => {
    const s = emptyState();
    applyImport(s, [{ legalName: "P Co", identifiers: [], facts: [] }], "x", ctx());
    const opp = createOpportunity(
      s,
      { companyId: s.companies[0]!.id, pipeline: "hscs_consulting" },
      ctx(),
    );
    const mk = () =>
      buildProposal(
        s,
        {
          opportunityId: opp,
          title: "T",
          preparedBy: "keith",
          lines: [
            {
              serviceId: "hscs_assessment",
              description: "Assessment",
              amountCents: 49_500,
              billing: "one_time",
            },
          ],
        },
        ctx(),
      );
    const a = mk();
    expect(() => approveProposal(s, a, ctx())).toThrow();
    approveOffer(s, "hscs_assessment", "keith", ctx());
    const b = mk();
    approveProposal(s, b, ctx());
    expect(s.proposals!.find((p) => p.id === b)!.status).toBe("approved");
  });
});
