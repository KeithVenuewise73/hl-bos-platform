/**
 * A cover letter assembled from facts the user approved. No AI service is called and no
 * data leaves the app. The job listing is untrusted: it is only used to CHOOSE among the
 * user's facts. Nothing from its description is ever copied into the letter.
 */
const STOP = new Set(
  "all new etc join help need looking ideal ensure role roles about after also and any are because been being both but can company could each experience from have into more most must our over role should some such team than that the their them then there these they this those through under using very was were what when where which while who will with within work working would years you your ability candidate including required requirements responsibilities strong preferred skills".split(
    " ",
  ),
);
/** "managed", "managing" and "management" count as one word; so do "route" and "routing". */
const stem = (w: string) =>
  w
    .replace(/(?<=.{4})(ments?|ings?|ers?|ed|es|s)$/, "")
    .replace(/(?<=.{3})e$/, "")
    .replace(/([bdgmnprt])\1$/, "$1");

/** Stem to the word as written, so that what matched can be read back. */
const words = (s: string) =>
  new Map(
    (s.toLowerCase().match(/[a-z][a-z+#-]{2,}/g) ?? [])
      .filter((w) => !STOP.has(w))
      .map((w) => [stem(w), w]),
  );

/** Best first. A word the job title uses counts twice. */
export function rankFacts(
  facts: readonly string[],
  title: string,
  description = "",
  limit = 3,
): { fact: string; shared: string[] }[] {
  const inTitle = words(title),
    wanted = words(`${title} ${description}`);
  return facts
    .map((fact, i) => {
      const hits = [...words(fact)].filter(([k]) => wanted.has(k));
      return {
        fact,
        i,
        score: hits.reduce((n, [k]) => n + (inTitle.has(k) ? 2 : 1), 0),
        shared: hits.map(([, w]) => w),
      };
    })
    .sort((a, b) => b.score - a.score || a.i - b.i)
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
  const ranked = rankFacts(a.facts, a.title, a.description ?? "");
  const related = ranked.filter((p) => p.shared.length > 0);
  const matched = related.length > 0;
  // Never pad the "relate most directly" list with facts that do not relate.
  const factsUsed = (matched ? related : ranked).map((p) => p.fact);
  const employer = oneLine(a.employer),
    title = oneLine(a.title);
  const lead = matched
    ? "These parts of my background relate most directly to what you describe:"
    : "A few points from my background:";
  const body = [
    `Dear ${employer} hiring team,`,
    `I am applying for the ${title} position at ${employer}.`,
    `${lead}\n${factsUsed.map((f) => `• ${f}`).join("\n")}`,
    `I would welcome a conversation about your priorities for this position and where I can contribute.`,
    `Sincerely,\n${oneLine(a.name)}`,
  ].join("\n\n");
  return { body: body.slice(0, 6000), factsUsed, matched };
}
