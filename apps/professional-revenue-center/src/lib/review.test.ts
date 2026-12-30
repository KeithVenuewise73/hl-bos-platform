import { describe, expect, it } from "vitest";
import { isApproved, reviewBasis, statedWithdrawn, withdrawnFacts } from "./review.ts";

const at = new Date();
describe("when an approval stands", () => {
  const basis = reviewBasis(2, ["a", "b"]);
  const letter = { approved_at: at, review_basis: basis };
  it("holds for the same résumé and facts in any order", () => {
    expect(isApproved(letter, reviewBasis(2, ["b", "a"]))).toBe(true);
  });
  it.each([
    ["a fact was removed", reviewBasis(2, ["a"])],
    ["a fact was removed and typed again", reviewBasis(2, ["a", "c"])],
    ["a fact was added", reviewBasis(2, ["a", "b", "c"])],
    ["the résumé was replaced", reviewBasis(3, ["a", "b"])],
    ["the résumé was deleted", reviewBasis(null, ["a", "b"])],
  ])("lapses when %s, however the letter is worded", (_, now) => {
    expect(isApproved(letter, now)).toBe(false);
  });
  it("is never assumed", () => {
    expect(isApproved({ approved_at: at, review_basis: null }, basis)).toBe(false);
    expect(isApproved({ approved_at: null, review_basis: basis }, basis)).toBe(false);
  });
  it("finds a withdrawn fact despite spacing and case", () => {
    expect(
      statedWithdrawn("I RAN the\n night  shift.", ["ran the night shift"], []),
    ).toEqual(["ran the night shift"]);
    expect(statedWithdrawn("Reworded.", ["ran the night shift"], [])).toEqual([]);
    expect(withdrawnFacts(["x", "y"], ["y"])).toEqual(["x"]);
  });
});
