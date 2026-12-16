/**
 * Revenue accounting in integer cents. The invariant that matters:
 * POTENTIAL (projected, contracted) is never added to EARNED or RECEIVED.
 *   projected -> contracted -> earned (work done) -> invoiced -> received
 */
export const REVENUE_STATUSES = [
  "projected",
  "contracted",
  "earned",
  "invoiced",
  "received",
] as const;
export type RevenueStatus = (typeof REVENUE_STATUSES)[number];
export interface RevenueRecord {
  id: string;
  stream: string;
  platform?: string;
  client?: string;
  status: RevenueStatus;
  amountCents: number;
  hours?: number;
  date: string;
}

export interface RevenueSummary {
  potentialCents: number; // projected only — never counted as income
  contractedCents: number; // signed but unworked
  earnedCents: number; // earned + invoiced + received
  outstandingCents: number; // earned or invoiced, not yet received
  receivedCents: number;
  billableHours: number;
  avgRealizedHourlyCents: number | null;
}

export function summarize(records: readonly RevenueRecord[]): RevenueSummary {
  const sum = (...s: RevenueStatus[]) =>
    records.filter((r) => s.includes(r.status)).reduce((a, r) => a + r.amountCents, 0);
  const worked = records.filter(
    (r) => ["earned", "invoiced", "received"].includes(r.status) && r.hours,
  );
  const hours = worked.reduce((a, r) => a + (r.hours ?? 0), 0);
  const pay = worked.reduce((a, r) => a + r.amountCents, 0);
  return {
    potentialCents: sum("projected"),
    contractedCents: sum("contracted"),
    earnedCents: sum("earned", "invoiced", "received"),
    outstandingCents: sum("earned", "invoiced"),
    receivedCents: sum("received"),
    billableHours: hours,
    avgRealizedHourlyCents: hours > 0 ? Math.round(pay / hours) : null,
  };
}

export function groupBy(
  records: readonly RevenueRecord[],
  key: "stream" | "platform" | "client",
): Record<string, RevenueSummary> {
  const g: Record<string, RevenueRecord[]> = {};
  for (const r of records) (g[r[key] ?? "unassigned"] ??= []).push(r);
  return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, summarize(v)]));
}
