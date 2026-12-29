import { describe, expect, it } from "vitest";

import { applyImport, type Ctx, type ProspectRow } from "./import.ts";
import type { AgencyState } from "./types.ts";

// Fictional companies only.
const ctx = (): Ctx => {
  let n = 0;
  return {
    now: () => new Date("2026-12-29T00:00:00Z"),
    newId: () => `id${++n}`,
    actor: "test",
  };
};
const empty = () =>
  ({
    companies: [],
    contacts: [],
    suppressions: [],
    events: [],
  }) as unknown as AgencyState;
const row = (legalName: string, extra: Partial<ProspectRow> = {}): ProspectRow => ({
  legalName,
  identifiers: [],
  facts: [],
  ...extra,
});
const dot = (value: string) =>
  ({ identifiers: [{ kind: "dot_number", value }] }) as Pick<
    ProspectRow,
    "identifiers"
  >;

const seeded = (extra: Partial<ProspectRow> = {}) => {
  const s = empty();
  const c = ctx();
  applyImport(s, [row("Example Freight LLC", { region: "NY", ...extra })], "seed", c);
  return { s, c };
};

describe("possible duplicates on import", () => {
  it("flags a lead with no identifiers that shares a name with a registered carrier", () => {
    const { s, c } = seeded(dot("111"));
    const r = applyImport(s, [row("Example Freight")], "web_lead", c);
    expect(r.created).toBe(1);
    expect(r.possibleDuplicates).toEqual([
      "Example Freight (same name as Example Freight LLC)",
    ]);
  });

  it("flags a different company name that reuses a contact email", () => {
    const contact = { email: "pat@example.test" };
    const { s, c } = seeded({ contact });
    const r = applyImport(s, [row("Example Hauling", { contact })], "web_lead", c);
    expect(r.possibleDuplicates).toEqual([
      "Example Hauling (same contact email as Example Freight LLC)",
    ]);
  });

  it("stays quiet for different DOT numbers, another state, or a real match", () => {
    const { s, c } = seeded(dot("111"));
    expect(
      applyImport(s, [row("Example Freight", dot("222"))], "x", c).possibleDuplicates,
    ).toBeUndefined();
    const other = seeded(dot("111"));
    expect(
      applyImport(other.s, [row("Example Freight", { region: "OH" })], "x", other.c)
        .possibleDuplicates,
    ).toBeUndefined();
    const same = applyImport(other.s, [row("Renamed", dot("111"))], "x", other.c);
    expect(same.matchedExisting).toBe(1);
    expect(same.possibleDuplicates).toBeUndefined();
  });
});
