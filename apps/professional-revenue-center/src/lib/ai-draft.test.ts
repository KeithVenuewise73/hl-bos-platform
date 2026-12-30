import { describe, expect, it } from "vitest";
import {
  draftProvider,
  redact,
  testDrafter,
  unsupported,
  withinBudget,
  type DraftInput,
} from "./ai-draft.ts";

const input: DraftInput = {
  employer: "Acme Freight",
  title: "Operations Manager",
  facts: [{ ref: "F1", text: "Managed dispatch for 12 drivers." }],
};

describe("opt-in drafting", () => {
  it("is off unless the test drafter is chosen; no live provider exists", () => {
    expect(draftProvider(null)).toBeNull();
    expect(draftProvider("openai")).toBeNull();
    expect(draftProvider("test")).toBe(testDrafter);
  });
  it("accepts a draft built from the facts", async () => {
    expect(unsupported(await testDrafter.draft(input), input)).toEqual([]);
  });
  it.each([
    ["an invented number", "I managed dispatch for 40 drivers.", ["F1"]],
    ["an invented credential", "I am a certified manager.", ["F1"]],
    ["an invented employer", "I managed dispatch at Amazon.", ["F1"]],
    ["a claim citing no fact", "I managed dispatch.", []],
    ["an unknown reference", "I am applying.", ["F9"]],
  ])("rejects %s", (_, text, factRefs) => {
    expect(unsupported([{ text, factRefs }], input)).not.toEqual([]);
  });
  it("removes contact details and the name", () => {
    const out = redact(
      "Jane Example, jane@example.test, (555) 010-0100, www.example.test led routing",
      "Jane Example",
    );
    expect(out).not.toMatch(/Jane|Example|555|example\.test/);
    expect(out).toContain("led routing");
  });
  it("refuses paid drafting without budget", () => {
    expect(withinBudget(0, 0, 0)).toBe(true);
    expect(withinBudget(5, 0, 0)).toBe(false);
    expect(withinBudget(5, 96, 100)).toBe(false);
    expect(withinBudget(5, 95, 100)).toBe(true);
    expect(withinBudget(NaN, 0, 100)).toBe(false);
  });
});
