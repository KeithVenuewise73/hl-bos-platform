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

export interface Assessment {
  prospectId: string;
  status: "assessed" | "not_assessed" | "duplicate" | "failed";
  reason: string | undefined;
  duplicateOf: string | undefined;
  /** What the input looked like, so a changed record is assessed again. */
  input: string;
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
  refresh?: boolean;
  delayMs?: number;
  /** Called after every record, so progress survives a stopped run. */
  save: (all: Assessment[]) => Promise<void>;
}

export interface AssessRun {
  assessments: Assessment[];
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

const blank = (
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
  const limit = Math.min(Math.max(1, deps.limit ?? DEFAULT_LIMIT), MAX_LIMIT);
  const byId = new Map(previous.map((a) => [a.prospectId, a]));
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
        r,
        "duplicate",
        "Shares a website, phone or name and address with another record. Check by hand; nothing was merged.",
        duplicateOf,
      );
    else if (!vertical)
      next = blank(
        r,
        "not_assessed",
        r.vertical
          ? `Business type "${r.vertical}" is not one the scanner scores.`
          : "Business type is unknown.",
      );
    else if (
      !deps.refresh &&
      prior?.status === "assessed" &&
      prior.input === JSON.stringify(r)
    )
      continue;
    else if (used >= limit) {
      remaining++;
      continue;
    } else if (!online && r.website && !/^none$/i.test(r.website))
      next = blank(r, "failed", "No internet connection; the website was not checked.");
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
          ...blank(r, "assessed", ""),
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
        next = blank(r, "failed", e instanceof Error ? e.message : String(e));
        // Keep the last good evidence for the retry.
        next.prospect = prior?.prospect;
      }
    }
    byId.set(r.id, next);
    await deps.save([...byId.values()]);
  }
  return { assessments: [...byId.values()], remaining };
}

/** Launch-preparation figures, counted from the results and nothing else. */
export function summarize(assessments: Assessment[], top = 100) {
  const count = (s: Assessment["status"]) =>
    assessments.filter((a) => a.status === s).length;
  return {
    assessed: count("assessed"),
    notAssessed: count("not_assessed"),
    duplicates: count("duplicate"),
    failed: count("failed"),
    topWebsiteOpportunities: assessments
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
