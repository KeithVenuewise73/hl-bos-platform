import { describe, expect, it } from "vitest";
import {
  assessFit,
  byCoverage,
  coverage,
  familiesFor,
  inFamily,
  requirementsIn,
  searchPlan,
} from "./fit.ts";

const facts = [
  "Managed carrier contracts and dispatch routing for a regional freight fleet.",
];

describe("fit against approved facts", () => {
  it("shows the fact behind each match and says when there is none", () => {
    const rows = assessFit({
      facts,
      description:
        "Requirements:\n- Experience managing carrier contracts and routing\n- Must have 10 years managing carrier contracts and routing\n- Experience with Salesforce renewals\nWe have snacks.",
    });
    expect(rows.map((r) => r.status)).toEqual(["related", "check", "gap"]);
    expect(rows[0]!.facts).toEqual(facts);
    expect(rows[2]!.facts).toEqual([]);
  });
  it("assesses nothing when nothing is asked", () => {
    expect(assessFit({ facts, description: null })).toEqual([]);
    expect(requirementsIn("Great place. Free coffee for everyone.")).toEqual([]);
  });
  it("keeps the two dashboards' role families apart", () => {
    expect(familiesFor("keith", "Director of Client Success")).toEqual([
      "Director / operations",
      "Customer success / account management",
    ]);
    expect(familiesFor("keith", "Medical Office Coordinator")).toEqual([]);
    expect(familiesFor("michelle", "Medical Office Coordinator")).toEqual([
      "Healthcare administration",
      "Administrative / office",
    ]);
    expect(familiesFor("michelle", "Supply Chain Consultant")).toEqual([]);
  });
  it("searches only with terms its own family filter would catch", () => {
    for (const kind of ["keith", "michelle"])
      for (const f of searchPlan(kind))
        for (const term of f.terms)
          expect(inFamily(term, f.key, kind), `${f.key}: ${term}`).toBe(true);
  });
  it("orders by requirements answered and puts the unknown last", () => {
    const rows = [
      "We are nice.",
      "Experience with Salesforce renewals.",
      "Experience managing carrier contracts and routing.",
    ];
    expect(byCoverage(rows, (d) => coverage(d, facts))).toEqual([
      rows[2],
      rows[1],
      rows[0],
    ]);
  });
});
