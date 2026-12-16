import type { CompUnit } from "./schema.ts";

export interface Comp {
  min?: number | undefined;
  max?: number | undefined;
  unit: CompUnit;
  estimatedHours?: number | undefined;
}

/** Convert to dollars per hour where that can be done without guessing; otherwise undefined. */
export function toHourly(
  c: Comp,
  hoursPerYear = 2080,
): { min?: number | undefined; max?: number | undefined } | undefined {
  const f = (v?: number): number | undefined => {
    if (v === undefined) return undefined;
    switch (c.unit) {
      case "hourly":
        return v;
      case "annual":
        return v / hoursPerYear;
      case "monthly":
        return (v * 12) / hoursPerYear;
      case "weekly":
        return v / 40;
      case "per_consultation":
      case "per_project":
        return c.estimatedHours ? v / c.estimatedHours : undefined;
      default:
        return undefined;
    }
  };
  const min = f(c.min),
    max = f(c.max);
  return min === undefined && max === undefined ? undefined : { min, max };
}

export function toAnnual(
  c: Comp,
  hoursPerYear = 2080,
): { min?: number | undefined; max?: number | undefined } | undefined {
  const f = (v?: number): number | undefined => {
    if (v === undefined) return undefined;
    switch (c.unit) {
      case "annual":
        return v;
      case "monthly":
        return v * 12;
      case "weekly":
        return v * 52;
      case "hourly":
        return v * hoursPerYear;
      default:
        return undefined;
    }
  };
  const min = f(c.min),
    max = f(c.max);
  return min === undefined && max === undefined ? undefined : { min, max };
}
