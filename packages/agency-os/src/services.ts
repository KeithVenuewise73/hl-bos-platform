import type { AgencyState, Company, Fact, Pipeline } from "./types.ts";

export type ServiceStatus = "active" | "provisional" | "inactive";

export interface Service {
  id: string;
  name: string;
  pipeline: Pipeline;
  status: ServiceStatus;
  /** One plain sentence a message may use when the service is cleared for outreach. */
  pitch: string;
  /** Words in a fact that suggest this service. Matched case-insensitively. */
  signals: string[];
  /** Fact areas to look in. Empty means any area. */
  areas: string[];
}

/**
 * The services Keith listed, as a configurable catalog. Every launch item is PROVISIONAL: it can be recommended to Keith
 * internally, but it is never named in outreach, and no price is ever shown, until a person marks it cleared in
 * settings (outreachServices) or its status becomes "active". Replace this list with the approved HLG catalog when it is
 * confirmed: I have not seen one.
 */
export const SERVICES: Service[] = [
  {
    id: "hscs_assessment",
    name: "HSCS Operations Assessment",
    pipeline: "hscs_consulting",
    status: "provisional",
    pitch:
      "a short, evidence-based assessment of how your operation runs and where it loses money",
    signals: [],
    areas: [],
  },
  {
    id: "transportation_consulting",
    name: "Transportation consulting",
    pipeline: "hscs_consulting",
    status: "provisional",
    pitch: "hands-on transportation and fleet operations consulting",
    signals: [
      "margin",
      "cost per mile",
      "utilization",
      "turnaround",
      "service failure",
      "new coo",
      "new director",
      "new operations",
    ],
    areas: ["trigger", "pain", "announcement", "expansion"],
  },
  {
    id: "safety_compliance_consulting",
    name: "Safety and compliance consulting",
    pipeline: "hscs_consulting",
    status: "provisional",
    pitch: "safety and compliance consulting for fleets",
    signals: [
      "csa",
      "violation",
      "out-of-service",
      "out of service",
      "safety rating",
      "audit",
      "accident",
      "crash",
      "compliance",
    ],
    areas: ["pain", "trigger", "review", "announcement"],
  },
  {
    id: "driver_recruitment",
    name: "Driver recruitment",
    pipeline: "hscs_driver_recruitment",
    status: "provisional",
    pitch: "driver recruitment and placement for carriers",
    signals: [
      "cdl",
      "driver",
      "now hiring",
      "hiring drivers",
      "drivers wanted",
      "driver shortage",
      "turnover",
    ],
    areas: ["hiring", "vacancy", "trigger", "pain"],
  },
  {
    id: "fleet_management",
    name: "Fleet management",
    pipeline: "herman_legacy_digital",
    status: "provisional",
    pitch: "fleet management software",
    signals: ["fleet", "maintenance", "telematics", "spreadsheet", "manual tracking"],
    areas: ["pain", "technology_change", "trigger"],
  },
  {
    id: "digital_dvir",
    name: "Digital DVIR",
    pipeline: "herman_legacy_digital",
    status: "provisional",
    pitch: "digital driver vehicle inspection reports",
    signals: ["dvir", "inspection", "paper log", "paper form", "pre-trip"],
    areas: ["pain", "technology_change"],
  },
  {
    id: "route_management",
    name: "Route management",
    pipeline: "herman_legacy_digital",
    status: "provisional",
    pitch: "route planning and management",
    signals: ["route", "routing", "last-mile", "last mile", "late deliver", "on-time"],
    areas: ["pain", "review", "trigger"],
  },
  {
    id: "dispatch_management",
    name: "Dispatch management",
    pipeline: "herman_legacy_digital",
    status: "provisional",
    pitch: "dispatch management",
    signals: ["dispatch", "dispatcher", "load board", "scheduling"],
    areas: ["pain", "hiring", "vacancy", "technology_change"],
  },
  {
    id: "driver_performance_analytics",
    name: "Driver performance analytics",
    pipeline: "herman_legacy_digital",
    status: "provisional",
    pitch: "driver performance analytics",
    signals: [
      "driver turnover",
      "scorecard",
      "fuel",
      "idling",
      "harsh braking",
      "retention",
    ],
    areas: ["pain", "trigger"],
  },
  {
    id: "truck_profitability_analytics",
    name: "Truck profitability analytics",
    pipeline: "herman_legacy_digital",
    status: "provisional",
    pitch: "truck-level profitability analytics",
    signals: ["profitab", "margin", "cost per mile", "fuel cost", "deadhead"],
    areas: ["pain", "trigger"],
  },
  {
    id: "website_hosting",
    name: "Website development and hosting",
    pipeline: "herman_legacy_digital",
    status: "provisional",
    pitch: "a professional website with hosting",
    signals: [
      "no website",
      "outdated website",
      "website not mobile",
      "no online presence",
    ],
    areas: ["pain", "technology_change", "inefficiency"],
  },
  {
    id: "ai_receptionist",
    name: "AI receptionist",
    pipeline: "herman_legacy_digital",
    status: "provisional",
    pitch: "an AI receptionist that answers calls",
    signals: ["missed call", "after hours", "answering service", "voicemail", "phone"],
    areas: ["pain", "review"],
  },
  {
    id: "digital_automation",
    name: "Digital automation",
    pipeline: "herman_legacy_digital",
    status: "provisional",
    pitch: "automation of manual back-office work",
    signals: ["manual", "spreadsheet", "paper", "re-enter", "data entry"],
    areas: ["pain", "inefficiency", "technology_change"],
  },
  {
    id: "hlg_software",
    name: "HLG software",
    pipeline: "herman_legacy_digital",
    status: "provisional",
    pitch: "software built by Herman Legacy Digital",
    signals: [],
    areas: [],
  },
  {
    id: "venuewise_hockey_iq",
    name: "Venuewise Hockey IQ",
    pipeline: "venuewise_sports_intelligence",
    status: "provisional",
    pitch: "hockey game analysis and player development insight",
    signals: ["hockey", "youth hockey", "hockey club", "hockey association"],
    areas: ["pain", "technology_change", "inefficiency"],
  },
  {
    id: "venuewise_facilityhuddle",
    name: "Venuewise FacilityHuddle",
    pipeline: "venuewise_sports_intelligence",
    status: "provisional",
    pitch: "scheduling and operations for athletic facilities",
    signals: ["ice rink", "arena scheduling", "facility scheduling", "sports facility"],
    areas: ["pain", "inefficiency", "technology_change"],
  },
];

export type Confidence = "verified" | "inferred";

export interface Recommendation {
  serviceId: string;
  confidence: Confidence;
  reason: string;
  /** Indexes into company.facts that support it. */
  evidence: number[];
  /** True only when the service is cleared for mention in outreach. */
  advertisable: boolean;
  source: "rules" | "ai";
}

export const serviceById = (id: string): Service | undefined =>
  SERVICES.find((s) => s.id === id);

/** Services a message may name: active, or explicitly cleared by a person. Nothing else, ever. */
export function advertisable(state: AgencyState, id: string): boolean {
  const sv = serviceById(id);
  return (
    !!sv &&
    (sv.status === "active" || (state.settings?.outreachServices ?? []).includes(id))
  );
}

const textOf = (f: Fact) =>
  `${f.statement} ${String(f.data?.["vertical"] ?? "")}`.toLowerCase();

/**
 * Rule-based recommendations from what is recorded about a company. Verified only when every supporting fact is
 * verified; otherwise inferred. A freight operator with a fleet in the mid-market band gets the baseline assessment as
 * an inference. Nothing is recommended on no evidence at all.
 */
export function recommend(state: AgencyState, company: Company): Recommendation[] {
  const out: Recommendation[] = [];
  for (const sv of SERVICES) {
    const hits: number[] = [];
    company.facts.forEach((f, i) => {
      if (sv.areas.length && !sv.areas.includes(f.area)) return;
      const t = textOf(f);
      if (sv.signals.some((w) => t.includes(w))) hits.push(i);
    });
    if (sv.id === "website_hosting" && !company.website) hits.push(-1);
    const real = hits.filter((i) => i >= 0);
    if (sv.id === "hscs_assessment") {
      const v = company.facts.findIndex((f) => f.area === "vertical");
      const fl = company.facts.findIndex((f) => f.area === "fleet");
      if (v >= 0 && fl >= 0) {
        out.push({
          serviceId: sv.id,
          confidence: "inferred",
          reason:
            "Freight operator with a mid-market fleet: the baseline entry service. Inferred from the public record, not from a stated need.",
          evidence: [v, fl],
          advertisable: advertisable(state, sv.id),
          source: "rules",
        });
      }
      continue;
    }
    if (!hits.length) continue;
    const verified =
      real.length > 0 && real.every((i) => company.facts[i]!.kind === "verified");
    out.push({
      serviceId: sv.id,
      confidence: verified ? "verified" : "inferred",
      reason:
        hits.includes(-1) && !real.length
          ? "No website is on file for this company."
          : `Matches what is recorded: ${real
              .map((i) => company.facts[i]!.statement)
              .join(" | ")
              .slice(0, 200)}`,
      evidence: real,
      advertisable: advertisable(state, sv.id),
      source: "rules",
    });
  }
  return out;
}

/**
 * Check an AI recommendation list against the facts and the catalog. Unknown services and out-of-range evidence are
 * dropped, the confidence is recomputed from the cited facts (the AI's own claim of "verified" is ignored), and
 * the advertisable flag comes from the catalog, never from the AI.
 */
export function validateAiRecommendations(
  state: AgencyState,
  company: Company,
  raw: unknown,
): Recommendation[] {
  const list = (raw as { recommendations?: unknown })?.recommendations;
  if (!Array.isArray(list))
    throw new Error("The AI answer was not in the expected shape.");
  const out: Recommendation[] = [];
  for (const r of list.slice(0, 8)) {
    const o = r as { serviceId?: unknown; reason?: unknown; evidence?: unknown };
    if (
      typeof o.serviceId !== "string" ||
      !serviceById(o.serviceId) ||
      typeof o.reason !== "string"
    )
      continue;
    const ev = Array.isArray(o.evidence)
      ? o.evidence.filter(
          (i): i is number => Number.isInteger(i) && i >= 0 && i < company.facts.length,
        )
      : [];
    if (!ev.length) continue; // a recommendation must cite at least one recorded fact
    out.push({
      serviceId: o.serviceId,
      confidence: ev.every((i) => company.facts[i]!.kind === "verified")
        ? "verified"
        : "inferred",
      reason: o.reason.slice(0, 300),
      evidence: ev,
      advertisable: advertisable(state, o.serviceId),
      source: "ai",
    });
  }
  return out;
}
