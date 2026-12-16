import type { ApplicationStage, ConsultingStage } from "./stages.ts";

/**
 * Historical, user-reported leads. NONE is a verified current opening. No URLs, no
 * invented compensation: where the brief gave no figure there is none here.
 * Loaded into a workspace by an explicit seed step after migration approval.
 */
export interface SeedLead {
  user: "keith" | "michelle";
  platform: string;
  title: string;
  category: string;
  stage: ApplicationStage | ConsultingStage;
  pipeline: "application" | "consulting";
  verification: "requires_verification" | "historical_closed";
  notes: string;
  compUnit?: "hourly";
  compAmount?: number;
  /** Potential revenue ONLY — never earned. */
  potentialRevenueCents?: { min: number; max: number };
  timeline?: string[];
  doNotRecommendAgain?: boolean;
}
const RV = "requires_verification" as const;
export const SEED_LEADS: readonly SeedLead[] = [
  {
    user: "keith",
    platform: "GLG",
    title: "Expedited & White-Glove Logistics Market Overview",
    category: "expert_network",
    pipeline: "consulting",
    stage: "rate_accepted",
    verification: RV,
    notes:
      "Recruiter: Louise Stephenson. Source: inbound LinkedIn outreach. $300/hour proposed and accepted by recruiter; est. 30–60 minutes. Awaiting client screening questions. Not a confirmed booking. Last known update: 2026-12-16.",
    compUnit: "hourly",
    compAmount: 300,
    potentialRevenueCents: { min: 15000, max: 30000 },
    timeline: [
      "Initial recruiter outreach received",
      "Keith responded",
      "$300/hour consulting rate proposed",
      "Recruiter accepted rate",
      "Keith provided email address",
      "Awaiting screening questions",
    ],
  },
  {
    user: "keith",
    platform: "Micro1",
    title: "Parcel Delivery Claims Specialist",
    category: "ai_expert_contract",
    pipeline: "application",
    stage: "assessment_invited",
    verification: RV,
    notes:
      "AI interview invitation received; ~30 minutes, desktop required, invitation indicated a 48-hour completion window. Current deadline and status must be verified before treating as active.",
  },
  {
    user: "keith",
    platform: "Micro1",
    title: "Fleet Safety / Dashcam Event Reviewer",
    category: "ai_expert_contract",
    pipeline: "application",
    stage: "not_selected",
    verification: "historical_closed",
    compUnit: "hourly",
    compAmount: 60,
    doNotRecommendAgain: true,
    notes:
      "Not selected. $60/hour advertised (historical). Interview feedback preserved as learning objectives. Do not recommend as a new discovery.",
  },
  ...(
    [
      ["Mercor", "Business Operations Expert"],
      ["OpenTrain AI", "Supply Chain Operations Expert"],
      ["Handshake AI", "Logistics Manager"],
      ["OpenTrain AI", "Logistics Planning Expert"],
      ["Micro1", "Transportation and Warehousing Expert"],
    ] as const
  ).map(([platform, title]): SeedLead => ({
    user: "keith",
    platform,
    title,
    category: "ai_expert_contract",
    pipeline: "application",
    stage: "discovered",
    verification: RV,
    notes: "Previously identified; requires current verification.",
  })),
  {
    user: "keith",
    platform: "Independent",
    title: "Driver recruitment partnership",
    category: "driver_recruitment",
    pipeline: "application",
    stage: "discovered",
    verification: RV,
    notes: "Previously identified; requires current verification.",
  },
  ...(
    [
      [
        "OpenTrain AI",
        "Medical Secretary or Administrative Expert",
        "ai_expert_contract",
      ],
      ["Handshake AI", "Healthcare Administration Expert", "ai_expert_contract"],
      ["OpenTrain AI", "Office Manager", "ai_expert_contract"],
      ["Turing", "Medical Secretary", "ai_expert_contract"],
      ["Meridial", "Administrative AI Evaluation", "ai_expert_contract"],
      ["Unspecified", "Remote Medical Scheduling", "healthcare_admin"],
      ["Unspecified", "Remote Patient Intake", "healthcare_admin"],
      ["Unspecified", "Virtual Administrative Assistance", "virtual_assistance"],
      ["Unspecified", "Small Business Executive Assistance", "virtual_assistance"],
    ] as const
  ).map(([platform, title, category]): SeedLead => ({
    user: "michelle",
    platform,
    title,
    category,
    pipeline: "application",
    stage: "discovered",
    verification: RV,
    notes:
      "Unverified research lead. Employer, pay, requirements and link not established.",
  })),
];
