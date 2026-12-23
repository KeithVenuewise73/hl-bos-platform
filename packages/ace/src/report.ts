import { audit } from "./engine.ts";
import { spentThisMonth } from "./providers.ts";
import { vendorOf } from "./roles.ts";
import { SYSTEM } from "./types.ts";
import type { AceState, Ctx, Task } from "./types.ts";

const DAY = 24 * 60 * 60 * 1000;
const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

/** Built only from the record. A quiet night reads as a quiet night. */
export function morningReport(s: AceState, now: Date): string {
  const since = new Date(now.getTime() - DAY).toISOString();
  const moved = (to: Task["status"]) =>
    s.tasks.filter((t) => t.history.some((h) => h.to === to && h.at >= since));
  const list = (title: string, items: string[]) => [
    `## ${title}`,
    ...(items.length ? items.map((i) => `- ${i}`) : ["- None."]),
    "",
  ];
  const waiting = s.tasks.filter((t) =>
    ["assigned", "revision_required", "under_review"].includes(t.status),
  );
  return [
    `# Executive morning report, ${now.toISOString().slice(0, 10)}`,
    "",
    s.stop.active
      ? `**Emergency stop is ON.** ${s.stop.reason ?? ""}`
      : "Emergency stop is off.",
    `AI spend this month: ${money(spentThisMonth(s, now))} of ${money(s.spend.authorizedMonthlyCents)} authorized.`,
    "",
    ...list(
      "Decisions waiting for you",
      s.approvals.filter((a) => a.status === "pending").map((a) => a.summary),
    ),
    ...list(
      "Completed in the last 24 hours",
      moved("completed").map((t) => `${t.title} (${t.assurance ?? "unreviewed"})`),
    ),
    ...list(
      "Blocked",
      s.tasks
        .filter((t) => t.status === "blocked")
        .map((t) => `${t.title}: ${t.blockedReason ?? "no reason recorded"}`),
    ),
    ...list(
      "Waiting for an AI to pick up",
      waiting.map((t) => {
        const role =
          t.status === "under_review" && t.reviewerRole ? t.reviewerRole : t.ownerRole;
        return `${t.title} (${vendorOf(s, role)}, ${t.status.replaceAll("_", " ")})`;
      }),
    ),
    ...list(
      "Messages in the last 24 hours, by how they travelled",
      Object.entries(
        s.messages
          .filter((m) => m.at >= since)
          .reduce<Record<string, number>>(
            (a, m) => ({ ...a, [m.channel]: (a[m.channel] ?? 0) + 1 }),
            {},
          ),
      ).map(([channel, n]) => `${channel.replaceAll("_", " ")}: ${n}`),
    ),
  ].join("\n");
}

/** At most one saved report a day, after the chosen hour (UTC). Keeps the last 30. */
export function saveDueReport(s: AceState, hourUtc: number, c: Ctx): boolean {
  const now = c.now();
  const date = now.toISOString().slice(0, 10);
  if (now.getUTCHours() < hourUtc || s.reports.some((r) => r.date === date))
    return false;
  s.reports.push({ date, at: now.toISOString(), markdown: morningReport(s, now) });
  s.reports = s.reports.slice(-30);
  audit(s, c, SYSTEM, "report.saved", date);
  return true;
}
