// The batch: one record at a time, throttled, saved after each so a stopped run
// picks up where it left off. A record that matches another (same website,
// phone, or name and address) is flagged, never merged and not scanned twice.

import {
  buildProspect,
  DEFAULT_SCORING_CONFIG,
  candidateKeys,
  effectiveQualification,
  type Candidate,
  type Finding,
  type Prospect,
  type WebEgress,
} from "@hl-bos/presence-scanner";

import { matchVertical, type RevenueRecord } from "./input.ts";

export const DEFAULT_LIMIT = 5;
export const MAX_LIMIT = 200;
/** As many demos as the ranked list holds. 0 assesses without building any. */
export const MAX_DEMOS = 100;

/** Refuses NaN, Infinity, fractions and anything outside the bounds. */
export function wholeNumber(
  value: number,
  name: string,
  min: number,
  max: number,
): number {
  if (!Number.isInteger(value) || value < min || value > max)
    throw new RangeError(`${name} must be a whole number from ${min} to ${max}.`);
  return value;
}

export interface Assessment {
  prospectId: string;
  status: "assessed" | "not_assessed" | "duplicate" | "failed";
  reason: string | undefined;
  duplicateOf: string | undefined;
  /** What the input looked like, so a changed record is assessed again. */
  input: string;
  assessedAt: string;
  /** Nothing beyond the homepage was looked at; no technology or CRM claims. */
  scope: "homepage_only";
  websiteOpportunity: boolean;
  deficiencies: Finding[];
  unknowns: Finding[];
  /** The scanner's full record: evidence, score, qualification, services. */
  prospect: Prospect | undefined;
}

export interface AssessDeps {
  egress: WebEgress;
  now: () => Date;
  actor: string;
  /** How many new websites to look at in this run. */
  limit?: number;
  /** Rescan anything assessed before this time. A limited run resumes. */
  refreshBefore?: Date;
  /** Results replaced in earlier runs, kept apart from the current ones. */
  history?: Assessment[];
  delayMs?: number;
  /** Called after every record, so progress survives a stopped run. */
  save: (all: Assessment[], history: Assessment[]) => Promise<void>;
}

export interface AssessRun {
  assessments: Assessment[];
  history: Assessment[];
  /** Records left for a later run because of the limit. */
  remaining: number;
}

const NO_SITE = ["none", "social_only", "link_in_bio", "retired_google_site"];
/** Not a comma-free town name, so the site builder will not print it as a city. */
const NO_TOWN = "Town unknown, not provided";

function candidate(r: RevenueRecord): Candidate {
  return {
    source: "import",
    name: r.name,
    address: r.address,
    phone: r.phone,
    email: r.email,
    website: r.website,
    place: undefined,
    importedRating: undefined,
    importedReviewCount: undefined,
  };
}

export function isWebsiteOpportunity(p: Prospect): boolean {
  if (NO_SITE.includes(p.websiteStatus)) return true;
  const c = p.score.components.find((x) => x.component === "website");
  return (
    p.websiteStatus === "ok" &&
    !!c &&
    c.status !== "not_checked" &&
    c.awarded >= c.max / 2
  );
}

/** The result still describes this record, and is not older than the refresh. */
export function isCurrent(
  a: Assessment,
  r: RevenueRecord,
  refreshBefore?: Date,
): boolean {
  return (
    a.input === JSON.stringify(r) &&
    (!refreshBefore || a.assessedAt >= refreshBefore.toISOString())
  );
}

const blank = (
  now: Date,
  r: RevenueRecord,
  status: Assessment["status"],
  reason: string,
  duplicateOf?: string,
): Assessment => ({
  prospectId: r.id,
  status,
  reason,
  duplicateOf,
  input: JSON.stringify(r),
  assessedAt: now.toISOString(),
  scope: "homepage_only",
  websiteOpportunity: false,
  deficiencies: [],
  unknowns: [],
  prospect: undefined,
});

export async function assessBatch(
  records: RevenueRecord[],
  previous: Assessment[],
  deps: AssessDeps,
): Promise<AssessRun> {
  // Checked before anything is fetched or saved.
  const limit = wholeNumber(deps.limit ?? DEFAULT_LIMIT, "limit", 1, MAX_LIMIT);
  if (deps.delayMs !== undefined) wholeNumber(deps.delayMs, "delayMs", 0, 3_600_000);
  if (deps.refreshBefore && Number.isNaN(deps.refreshBefore.getTime()))
    throw new RangeError("refreshBefore is not a valid date.");
  const byId = new Map(previous.map((a) => [a.prospectId, a]));
  const history = [...(deps.history ?? [])];
  // A run stopped between the two writes meets the same result again.
  const keyOf = (a: Assessment) =>
    JSON.stringify([a.prospectId, a.assessedAt, a.input]);
  const archived = new Set(history.map(keyOf));
  const owners = new Map<string, string>();
  const online = deps.egress.online ? await deps.egress.online() : true;
  let used = 0;
  let remaining = 0;

  for (const r of records) {
    const c = candidate(r);
    const keys = candidateKeys(c);
    const duplicateOf = keys.map((k) => owners.get(k)).find((id) => id !== undefined);
    if (!duplicateOf) for (const k of keys) owners.set(k, r.id);

    const prior = byId.get(r.id);
    const vertical = matchVertical(r.vertical);
    let next: Assessment;
    if (duplicateOf)
      next = blank(
        deps.now(),
        r,
        "duplicate",
        "Shares a website, phone or name and address with another record. Check by hand; nothing was merged.",
        duplicateOf,
      );
    else if (!vertical)
      next = blank(
        deps.now(),
        r,
        "not_assessed",
        !r.vertical && r.sector
          ? `Sector "${r.sector}" has no scanner business type in the export's "sectors" table.`
          : r.vertical
            ? `Business type "${r.vertical}" is not one the scanner scores.`
            : "Business type is unknown.",
      );
    else if (prior?.status === "assessed" && isCurrent(prior, r, deps.refreshBefore))
      continue;
    else if (used >= limit) {
      remaining++;
      continue;
    } else if (!online && r.website && !/^none$/i.test(r.website))
      next = blank(
        deps.now(),
        r,
        "failed",
        "No internet connection; the website was not checked.",
      );
    else {
      if (used > 0 && deps.delayMs)
        await new Promise((done) => setTimeout(done, deps.delayMs));
      used++;
      try {
        const p = await buildProspect(
          { key: keys[0] ?? `name:${r.name}`, keys, merged: c, members: [c] },
          {
            vertical,
            market: { label: r.town ?? NO_TOWN, zip: undefined, radiusMiles: 0 },
            centre: undefined,
            egress: deps.egress,
            now: deps.now(),
            newId: () => r.id,
            scanId: `revenue-${deps.now().getTime()}`,
            existing: prior?.prospect,
            actor: deps.actor,
            freshPlaces: false,
            online,
            config: DEFAULT_SCORING_CONFIG,
          },
        );
        next = {
          ...blank(deps.now(), r, "assessed", ""),
          reason: undefined,
          websiteOpportunity: isWebsiteOpportunity(p),
          deficiencies: p.findings.filter(
            (f) => f.status === "missing" || f.status === "not_found",
          ),
          unknowns: p.findings.filter((f) =>
            ["blocked", "not_checked", "needs_verification"].includes(f.status),
          ),
          prospect: p,
        };
      } catch (e) {
        next = blank(
          deps.now(),
          r,
          "failed",
          e instanceof Error ? e.message : String(e),
        );
      }
    }
    // The retry still knows the last good evidence and corrections.
    if (next.status === "failed") next.prospect = prior?.prospect;
    // A completed assessment is archived whole whenever anything replaces it,
    // a failed refresh included. History is only ever added to.
    if (prior?.status === "assessed" && !archived.has(keyOf(prior))) {
      archived.add(keyOf(prior));
      history.push(prior);
    }
    byId.set(r.id, next);
    await deps.save([...byId.values()], history);
  }
  return { assessments: [...byId.values()], history, remaining };
}

/**
 * Launch-preparation figures for the records in the current export only. A
 * result for a record that has left the export, has changed, or predates a
 * refresh is not counted or ranked; `pending` counts records still to do.
 */
export function summarize(
  assessments: Assessment[],
  records: RevenueRecord[],
  options: { top?: number; refreshBefore?: Date } = {},
) {
  const top = wholeNumber(options.top ?? MAX_DEMOS, "top", 0, MAX_DEMOS);
  const byId = new Map(assessments.map((a) => [a.prospectId, a]));
  const current = records.flatMap((r) => {
    const a = byId.get(r.id);
    return a && isCurrent(a, r, options.refreshBefore) ? [a] : [];
  });
  const count = (s: Assessment["status"]) =>
    current.filter((a) => a.status === s).length;
  return {
    scope: "homepage_only" as const,
    assessed: count("assessed"),
    notAssessed: count("not_assessed"),
    duplicates: count("duplicate"),
    failed: count("failed"),
    pending: records.length - current.length,
    topWebsiteOpportunities: current
      .filter(
        (a) =>
          a.status === "assessed" &&
          a.websiteOpportunity &&
          a.prospect &&
          effectiveQualification(a.prospect.qualification) === "qualified",
      )
      .sort((x, y) => y.prospect!.score.total - x.prospect!.score.total)
      .slice(0, top)
      .map((a) => ({
        prospectId: a.prospectId,
        name: a.prospect!.name,
        score: a.prospect!.score.total,
        checkedOutOf: a.prospect!.score.checkedMax,
        websiteStatus: a.prospect!.websiteStatus,
      })),
  };
}
