/**
 * A cover letter assembled from facts the user approved. No AI service is called and no
 * data leaves the app. The job listing is untrusted: it is only used to CHOOSE among the
 * user's facts. Nothing from its description is ever copied into the letter.
 */
const STOP = new Set(
  "about after also and any are because been being both but can company could each experience from have into more most must our over role should some such team than that the their them then there these they this those through under using very was were what when where which while who will with within work working would years you your ability candidate including required requirements responsibilities strong preferred skills".split(
    " ",
  ),
);
const words = (s: string) =>
  new Set(
    (s.toLowerCase().match(/[a-z][a-z+#-]{2,}/g) ?? [])
      .map((w) => w.replace(/(?<=[a-z]{3})s$/, ""))
      .filter((w) => !STOP.has(w)),
  );

export function rankFacts(
  facts: readonly string[],
  listing: string,
  limit = 3,
): { fact: string; shared: string[] }[] {
  const wanted = words(listing);
  return facts
    .map((fact, i) => ({
      fact,
      i,
      shared: [...words(fact)].filter((w) => wanted.has(w)),
    }))
    .sort((a, b) => b.shared.length - a.shared.length || a.i - b.i)
    .slice(0, limit)
    .map(({ fact, shared }) => ({ fact, shared }));
}

/** Employer and title come from a listing: one short line each. */
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 120);

export function composeLetter(a: {
  name: string;
  employer: string;
  title: string;
  description?: string | null;
  facts: readonly string[];
}): { body: string; factsUsed: string[]; matched: boolean } | null {
  if (!a.facts.length) return null;
  const picked = rankFacts(a.facts, `${a.title} ${a.description ?? ""}`);
  const matched = picked.some((p) => p.shared.length > 0);
  const factsUsed = picked.map((p) => p.fact);
  const employer = oneLine(a.employer),
    title = oneLine(a.title);
  const lead = matched
    ? "These parts of my background relate most directly to what you describe:"
    : "A few points from my background:";
  const body = [
    `Dear ${employer} hiring team,`,
    `I am applying for the ${title} position.`,
    `${lead}\n${factsUsed.map((f) => `• ${f}`).join("\n")}`,
    `I would welcome a conversation about your priorities for this position and where I can contribute.`,
    `Sincerely,\n${oneLine(a.name)}`,
  ].join("\n\n");
  return { body: body.slice(0, 6000), factsUsed, matched };
}
