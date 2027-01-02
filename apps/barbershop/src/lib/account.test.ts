import { describe, expect, it } from "vitest";
import { inviteToken, safeNext } from "./account";

describe("safeNext", () => {
  it("keeps a path on this app", () => {
    expect(safeNext("/salon/abc?date=2027-01-09")).toBe("/salon/abc?date=2027-01-09");
  });
  it.each([
    null,
    "",
    "https://example.test",
    "//example.test",
    "/\\example.test",
    "/\t/example.test",
    "javascript:alert(1)",
  ])("sends %j home", (next) => expect(safeNext(next)).toBe("/"));
});

describe("inviteToken", () => {
  const token = `${"a".repeat(24)}.${"0".repeat(64)}`;
  it("reads it from the fragment", () => {
    expect(inviteToken(`#${token}`)).toBe(token);
  });
  it.each(["", "#", "#abc.def", `#${token}x`, `#?${token}`])("refuses %j", (f) =>
    expect(inviteToken(f)).toBeNull(),
  );
});
