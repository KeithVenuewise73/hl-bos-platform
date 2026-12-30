/**
 * HSCS driver recruitment: the employer research queue, launch readiness, and a test-only placement simulation.
 *
 * Employers only. No candidate personal data is accepted anywhere here. Nothing sends, invoices or pays anyone.
 * The offer's legal hold (catalog.ts) is read on every gate and is never changed by this module.
 */
import { offers } from "./catalog.ts";
import { parseCsv } from "./csv.ts";
import { applyImport, type Ctx, type ProspectRow } from "./import.ts";
import type { AgencyState, Fact } from "./types.ts";

export const DIVISION_RECRUITMENT = "hscs_driver_recruitment";

/** Three different claims that must never be confused: we found it, it is hiring, the employer told us so. */
export type RecruitStatus = "identified" | "hiring_verified" | "employer_confirmed";
export type JobOrderStatus = "none" | "requested" | "received" | "approved" | "closed";
export type FeeAgreementStatus = "none" | "drafted" | "signed";

export interface RecruitRecord {
  companyId: string;
  dotNumber: string;
  /** As filed by the carrier. Unset means unknown, never zero. */
  powerUnits?: number;
  cdlDrivers?: number;
  openingsA?: number;
  openingsB?: number;
  sourceUrl: string;
  sourceDate: string;
  hiringEvidenceUrl?: string;
  hiringEvidenceDate?: string;
  confidence: "low" | "medium" | "high";
  /** A role to ask for, such as "Safety or recruiting manager". Never a person's name. */
  decisionMakerRole?: string;
  status: RecruitStatus;
  jobOrder: JobOrderStatus;
  feeAgreement: FeeAgreementStatus;
  followUpOn?: string;
  /** The employer pays; a driver is never charged directly or indirectly. */
  employerPaidOnly: true;
}

export const MAX_QUEUE_IMPORT = 500;

const COLUMNS = [
  "company",
  "dot_number",
  "city",
  "state",
  "power_units",
  "cdl_drivers",
  "openings_class_a",
  "openings_class_b",
  "source_url",
  "source_date",
  "hiring_evidence_url",
  "hiring_evidence_date",
  "decision_maker_role",
] as const;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HTTPS = /^https:\/\/\S+$/;

export interface QueueReport {
  added: number;
  alreadyQueued: number;
  skipped: { line: number; reason: string }[];
  ignoredColumns: string[];
  possibleDuplicates: string[];
  /** Companies another division already holds. They are queued but stay with that division. */
  heldElsewhere: string[];
}

/**
 * Add carriers to the research queue from CSV. Companies go through the same import and duplicate checks as every other
 * prospect. A file can never make a record anything but "identified": hiring and orders are recorded by a person.
 */
export function importRecruitCsv(s: AgencyState, text: string, ctx: Ctx): QueueReport {
  const table = parseCsv(text);
  const header = (table[0] ?? []).map((h) => h.trim().toLowerCase());
  for (const need of ["company", "dot_number", "source_url", "source_date"])
    if (!header.includes(need)) throw new Error(`The file needs a "${need}" column.`);
  if (table.length < 2) throw new Error("The file has no carriers.");
  if (table.length - 1 > MAX_QUEUE_IMPORT)
    throw new Error(`Import at most ${MAX_QUEUE_IMPORT} carriers at a time.`);

  const rep: QueueReport = {
    added: 0,
    alreadyQueued: 0,
    skipped: [],
    ignoredColumns: header.filter(
      (h) => h && !(COLUMNS as readonly string[]).includes(h),
    ),
    possibleDuplicates: [],
    heldElsewhere: [],
  };
  const queue = (s.recruiting ??= {});
  const dots = new Set(Object.values(queue).map((r) => r.dotNumber));

  table.slice(1).forEach((cells, n) => {
    const line = n + 2;
    const get = (k: (typeof COLUMNS)[number]) =>
      (cells[header.indexOf(k)] ?? "").trim();
    const skip = (reason: string) => void rep.skipped.push({ line, reason });
    const name = get("company");
    const dot = get("dot_number").replace(/^0+/, "");
    const sourceUrl = get("source_url");
    const sourceDate = get("source_date");
    if (!name) return skip("No company name.");
    if (!/^\d{1,9}$/.test(dot)) return skip("The DOT number must be digits only.");
    if (!HTTPS.test(sourceUrl)) return skip("The source must be an https link.");
    if (!DATE.test(sourceDate)) return skip("The source date must be YYYY-MM-DD.");
    if (dots.has(dot)) return void rep.alreadyQueued++;
    const count = (k: (typeof COLUMNS)[number]) => {
      const v = get(k);
      return /^\d{1,6}$/.test(v) ? Number(v) : undefined;
    };
    const powerUnits = count("power_units");
    const fact: Fact = {
      kind: "inferred",
      area: "fleet",
      statement: `Carrier filing: DOT ${dot}${powerUnits === undefined ? "" : `, ${powerUnits} power units`}`,
      sourceUrl,
      sourceDate,
      ...(powerUnits === undefined ? {} : { data: { powerUnits } }),
    };
    const row: ProspectRow = {
      legalName: name,
      identifiers: [{ kind: "dot_number", value: dot }],
      facts: [fact],
      ...(get("city") ? { city: get("city") } : {}),
      ...(get("state") ? { region: get("state").toUpperCase() } : {}),
    };
    const r = applyImport(s, [row], "recruitment_queue", ctx);
    rep.possibleDuplicates.push(...(r.possibleDuplicates ?? []));
    const co = s.companies.find((c) =>
      c.identifiers.some((i) => i.kind === "dot_number" && i.value === dot),
    )!;
    // Claiming for recruitment keeps the consulting lane from drafting outreach to these employers.
    if (!co.claimedBy) co.claimedBy = DIVISION_RECRUITMENT;
    else if (co.claimedBy !== DIVISION_RECRUITMENT)
      rep.heldElsewhere.push(co.legalName);

    const evidence = get("hiring_evidence_url");
    const openingsA = count("openings_class_a");
    const openingsB = count("openings_class_b");
    const cdlDrivers = count("cdl_drivers");
    const role = get("decision_maker_role").slice(0, 80);
    queue[co.id] = {
      companyId: co.id,
      dotNumber: dot,
      ...(powerUnits === undefined ? {} : { powerUnits }),
      ...(cdlDrivers === undefined ? {} : { cdlDrivers }),
      ...(openingsA === undefined ? {} : { openingsA }),
      ...(openingsB === undefined ? {} : { openingsB }),
      sourceUrl,
      sourceDate,
      // A link in a file is a lead to check, not proof: status stays "identified".
      ...(HTTPS.test(evidence) && DATE.test(get("hiring_evidence_date"))
        ? {
            hiringEvidenceUrl: evidence,
            hiringEvidenceDate: get("hiring_evidence_date"),
          }
        : {}),
      confidence: "low",
      ...(role && !role.includes("@") ? { decisionMakerRole: role } : {}),
      status: "identified",
      jobOrder: "none",
      feeAgreement: "none",
      employerPaidOnly: true,
    };
    dots.add(dot);
    rep.added++;
  });
  if (rep.added)
    s.events.push({
      at: ctx.now().toISOString(),
      actor: ctx.actor,
      type: "recruit_queue_imported",
      refId: "recruitment",
      detail: `${rep.added} added`,
    });
  return rep;
}

/** A person records that they checked a carrier's own hiring page. Employer confirmation is not possible while held. */
export function verifyHiring(
  s: AgencyState,
  companyId: string,
  url: string,
  ctx: Ctx,
): void {
  const r = s.recruiting?.[companyId];
  if (!r) throw new Error("That carrier is not in the recruitment queue.");
  if (!HTTPS.test(url)) throw new Error("Give the https link you checked.");
  r.status = "hiring_verified";
  r.confidence = "medium";
  r.hiringEvidenceUrl = url;
  r.hiringEvidenceDate = ctx.now().toISOString().slice(0, 10);
  s.events.push({
    at: ctx.now().toISOString(),
    actor: ctx.actor,
    type: "recruit_hiring_verified",
    refId: companyId,
  });
}

/** The legal hold on the recruitment offer, or undefined once a reviewed code change removes it. */
export function recruitmentHold(s: AgencyState): string | undefined {
  return offers(s).find((o) => o.id === "driver_placement")?.legalHold;
}

export interface Gate {
  label: string;
  state: "done" | "open" | "blocked";
  detail: string;
}

export interface RecruitmentReadiness {
  canLaunch: boolean;
  queued: number;
  hiringVerified: number;
  employerConfirmed: number;
  gates: Gate[];
  nextActions: string[];
}

export function recruitmentReadiness(s: AgencyState): RecruitmentReadiness {
  const all = Object.values(s.recruiting ?? {});
  const verified = all.filter((r) => r.status === "hiring_verified").length;
  const confirmed = all.filter((r) => r.status === "employer_confirmed").length;
  const hold = recruitmentHold(s);
  const gates: Gate[] = [
    {
      label: "Employer research queue",
      state: all.length ? "done" : "open",
      detail: all.length
        ? `${all.length} carriers identified from public records.`
        : "No carriers loaded yet.",
    },
    {
      label: "Hiring checked on the carrier's own pages",
      state: verified + confirmed ? "done" : "open",
      detail: `${verified + confirmed} of ${all.length} checked. A census filing does not show that a carrier is hiring.`,
    },
    {
      label: "New York licensing answer (items 9 and 13)",
      state: hold ? "blocked" : "done",
      detail: hold ?? "No hold is recorded.",
    },
    {
      label: "Employer agreement, offer wording and candidate consent reviewed",
      state: "open",
      detail: "Drafts only. Nothing is approved for publication.",
    },
    {
      label: "Fee schedule approved",
      state: "open",
      detail: "Milestone timing is a proposal. No price is approved for sale.",
    },
  ];
  const nextActions = [
    ...(all.length ? [] : ["Load the research queue file below."]),
    ...(all.length && !(verified + confirmed)
      ? ["Check the top carriers' own hiring pages and record the link."]
      : []),
    ...(hold
      ? [
          "Send the written licensing question to counsel or the New York Department of Labor (a person decides and sends it).",
        ]
      : []),
    "Have counsel review the employer agreement checklist and candidate consent text.",
  ];
  return {
    // No launch path exists in code while any gate is open; contracts and pricing are never marked done here.
    canLaunch: false,
    queued: all.length,
    hiringVerified: verified,
    employerConfirmed: confirmed,
    gates,
    nextActions,
  };
}

/** Spreadsheet-safe CSV: a cell that a spreadsheet would run as a formula is prefixed with an apostrophe. */
export function recruitQueueCsv(s: AgencyState): string {
  const cell = (v: string | number | undefined) => {
    let t = v === undefined ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
    return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const head = [
    ...COLUMNS,
    "status",
    "confidence",
    "job_order",
    "fee_agreement",
    "follow_up_on",
  ];
  const rows = Object.values(s.recruiting ?? {}).map((r) => {
    const c = s.companies.find((x) => x.id === r.companyId);
    return [
      c?.legalName,
      r.dotNumber,
      c?.city,
      c?.region,
      r.powerUnits,
      r.cdlDrivers,
      r.openingsA,
      r.openingsB,
      r.sourceUrl,
      r.sourceDate,
      r.hiringEvidenceUrl,
      r.hiringEvidenceDate,
      r.decisionMakerRole,
      r.status,
      r.confidence,
      r.jobOrder,
      r.feeAgreement,
      r.followUpOn,
    ]
      .map(cell)
      .join(",");
  });
  return [head.join(","), ...rows].join("\n") + "\n";
}
