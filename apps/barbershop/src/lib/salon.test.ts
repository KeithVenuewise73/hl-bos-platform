import { describe, expect, it } from "vitest";
import { cents, isDate, isId, isTime, salonTime } from "./salon";

describe("salon input", () => {
  it("reads a price in dollars and refuses anything else", () => {
    expect(cents("45")).toBe(4500);
    expect(cents("$45.5")).toBe(4550);
    expect(cents("0.05")).toBe(5);
    for (const bad of ["", "-1", "1.234", "forty", "1e3"])
      expect(cents(bad)).toBeNull();
  });

  it("accepts only real shapes for ids, days and times", () => {
    expect(isId("00000000-0000-4000-8000-000000000001")).toBe(true);
    expect(isId("1 or 1=1")).toBe(false);
    expect(isDate("2027-01-04")).toBe(true);
    expect(isDate("tomorrow")).toBe(false);
    expect(isTime("09:30")).toBe(true);
    expect(isTime("24:00")).toBe(false);
  });

  it("shows a time on the salon's clock on both sides of a clock change", () => {
    const zone = "America/New_York";
    expect(salonTime("2027-03-13T14:00:00Z", zone)).toBe("09:00");
    expect(salonTime("2027-03-15T13:00:00Z", zone)).toBe("09:00");
    expect(salonTime("2027-06-01T23:30:00Z", "Australia/Adelaide")).toBe("09:00");
  });
});
