/**
 * Opt-in drafting behind a provider interface. NO live AI provider exists in this code:
 * the only implementation is a synthetic test drafter, off unless PRC_AI_DRAFTING=test.
 * Adding a paid provider is the owner's decision (keys, fees, data leaving the app).
 */
import { loadConfig } from "./config.ts";

export interface DraftInput {
  employer: string;
  title: string;
  facts: { ref: string; text: string }[];
}
export interface Paragraph {
  text: string;
  factRefs: string[];
}
export interface DraftProvider {
  id: string;
  label: string;
  estimateCents(input: DraftInput): number;
  draft(input: DraftInput): Promise<Paragraph[]>;
}

export const testDrafter: DraftProvider = {
  id: "test",
  label: "the test drafter (not AI, nothing leaves this server)",
  estimateCents: () => 0,
  draft: (i) =>
    Promise.resolve([
      {
        text: `I am applying for the ${i.title} position at ${i.employer}.`,
        factRefs: [],
      },
      ...i.facts.slice(0, 3).map((f) => ({ text: f.text, factRefs: [f.ref] })),
      { text: "I would welcome a conversation about this position.", factRefs: [] },
    ]),
};

export function draftProvider(
  setting: string | null | undefined = loadConfig().aiDrafting,
): DraftProvider | null {
  return setting === "test" ? testDrafter : null;
}

/** Contact details and the person's name never go to a provider. */
export function redact(text: string, name: string): string {
  let out = text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[removed]")
    .replace(/(https?:\/\/|www\.)\S+/gi, "[removed]")
    .replace(/(\+?\d[\s.-]?)?(\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}/g, "[removed]");
  for (const part of name.split(/\s+/).filter((p) => p.length > 2))
    out = out.replace(
      new RegExp(`\\b${part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"),
      "[name]",
    );
  return out;
}

export const withinBudget = (estimate: number, spent: number, budget: number) =>
  Number.isFinite(estimate) &&
  estimate >= 0 &&
  (estimate === 0 || spent + estimate <= budget);

/** Plain connecting words a draft may use without a fact behind them. */
const PLAIN = new Set(
  "a an and am applying apply about also are as at be been being by can could dear for from have hiring i in into is it me my of on or our position role team that the their this to was welcome where which will with would you your conversation priorities contribute experience background work look forward discuss opportunity thank sincerely interest interested".split(
    " ",
  ),
);
const terms = (s: string) => s.toLowerCase().match(/[a-z0-9$%]+/g) ?? [];

/**
 * Rejects a draft that uses any word or number its cited facts (or the job title and
 * employer) do not contain. Deliberately strict. It is a filter, not proof of truth:
 * the user still edits and approves.
 */
export function unsupported(paragraphs: Paragraph[], input: DraftInput): string[] {
  const byRef = new Map(input.facts.map((f) => [f.ref, f.text]));
  const bad: string[] = [];
  for (const p of paragraphs) {
    const cited = p.factRefs.map((r) => byRef.get(r));
    if (cited.some((c) => c === undefined)) bad.push("unknown fact reference");
    const allowed = new Set(
      terms(`${input.title} ${input.employer} ${cited.join(" ")}`),
    );
    bad.push(...terms(p.text).filter((t) => !allowed.has(t) && !PLAIN.has(t)));
  }
  return [...new Set(bad)];
}
