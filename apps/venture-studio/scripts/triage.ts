// Turns a discovery corpus into the CEO review report (markdown).
//   pnpm --filter @hl-bos/venture-studio-app triage <corpus.json> <report.md> [--top N] [--note "text"]
import { readFileSync, writeFileSync } from "node:fs";
import { triage, type DiscoveryRun } from "@hl-bos/venture-studio";

const [inp, out] = [process.argv[2], process.argv[3]];
const opt = (n: string): string | undefined => {
  const i = process.argv.indexOf(n);
  return i > 0 ? process.argv[i + 1] : undefined;
};
if (!inp || !out) {
  console.error("usage: triage.ts <corpus.json> <report.md> [--top N] [--note text]");
  process.exit(2);
}

const run = JSON.parse(readFileSync(inp, "utf8")) as DiscoveryRun;
const topN = Number(opt("--top") ?? 25);
const t = triage(run.opportunities, "2026-11-28", topN);
const note = opt("--note");
const esc = (s: string | null) =>
  (s ?? "").replace(/\|/g, "/").replace(/\s+/g, " ").slice(0, 110);

const lines = [
  "# Discovery review — shortlists by area",
  "",
  note ? `> **${note}**\n` : "",
  `Corpus: ${t.total.toLocaleString()} repositories · ${t.flaggedNotProduct.toLocaleString()} flagged as reading lists/courses (kept, not scored) · ${t.considered.toLocaleString()} scored.`,
  `Scoring: popularity (measured) and HLG suitability (**estimated**) — never blended. Market size, customers, pricing and competitors are **not yet researched**.`,
  "",
];
for (const [key, a] of Object.entries(t.areas)) {
  lines.push(
    `## ${a.label} — ${a.count.toLocaleString()} repositories`,
    `Ranked by **${a.rankedBy}**. Top ${a.top.length}:`,
    "",
    "| # | Repository | Stars | Pop. | Suit. | Lang | Licence | What it is |",
    "|---|---|---|---|---|---|---|---|",
  );
  a.top.forEach((r, i) =>
    lines.push(
      `| ${i + 1} | [${r.fullName}](${r.url}) | ${r.stars.toLocaleString()} | ${r.popularity ?? "–"} | ${r.suitability ?? "–"} | ${r.language ?? "–"} | ${r.license ?? "–"} | ${esc(r.description)} |`,
    ),
  );
  lines.push("");
  void key;
}
writeFileSync(out, lines.join("\n"));
console.log(
  Object.entries(t.areas)
    .map(([k, a]) => `${k}: ${a.count}`)
    .join(" · "),
  `· flagged ${t.flaggedNotProduct}`,
);
