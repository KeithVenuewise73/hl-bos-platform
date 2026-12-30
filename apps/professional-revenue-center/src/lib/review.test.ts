import { describe, expect, it } from "vitest";
import { isApproved, statedWithdrawn, withdrawnFacts } from "./review.ts";

const at = new Date();
describe("when an approval stands", () => {
  it("holds only for the generation it was given at", () => {
    const letter = { approved_at: at, review_basis: "4" };
    expect(isApproved(letter, "4")).toBe(true);
    expect(isApproved(letter, "5")).toBe(false);
  });
  it("is never assumed", () => {
    expect(isApproved({ approved_at: at, review_basis: null }, "0")).toBe(false);
    expect(isApproved({ approved_at: null, review_basis: "0" }, "0")).toBe(false);
  });
  it("finds a withdrawn fact despite spacing and case", () => {
    expect(
      statedWithdrawn("I RAN the\n night  shift.", ["ran the night shift"], []),
    ).toEqual(["ran the night shift"]);
    expect(statedWithdrawn("Reworded.", ["ran the night shift"], [])).toEqual([]);
    expect(withdrawnFacts(["x", "y"], ["y"])).toEqual(["x"]);
  });
});
