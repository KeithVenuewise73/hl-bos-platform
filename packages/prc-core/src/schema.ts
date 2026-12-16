import { z } from "zod";
import { OPPORTUNITY_CATEGORIES } from "./stages.ts";

export const COMP_UNITS = [
  "hourly",
  "annual",
  "monthly",
  "weekly",
  "per_project",
  "per_consultation",
  "per_placement",
  "commission",
  "unknown",
] as const;
export type CompUnit = (typeof COMP_UNITS)[number];

const url = z.url({ protocol: /^https?$/ });
const isoDate = z.iso.datetime({ offset: true }).or(z.iso.date());

/** One discovered opportunity as submitted by a discovery worker. Strict: unknown keys are rejected. */
export const OpportunityRecordSchema = z
  .strictObject({
    external_source_id: z.string().min(1).max(200),
    /** Optional. If present it must equal the credential's workspace; it never selects one. */
    workspace_id: z.uuid().optional(),
    user_id: z.uuid().optional(),
    batch_id: z.uuid().optional(),
    discovered_at: isoDate.optional(),
    employer: z.string().min(1).max(200),
    title: z.string().min(1).max(300),
    category: z.enum(OPPORTUNITY_CATEGORIES),
    description: z.string().max(20000).optional(),
    source_url: url.optional(),
    application_url: url.optional(),
    location: z.string().max(300).optional(),
    work_mode: z.enum(["remote", "hybrid", "onsite", "unknown"]).default("unknown"),
    employment_type: z
      .enum(["w2", "1099", "contract", "consulting", "commission", "unknown"])
      .default("unknown"),
    posted_at: isoDate.optional(),
    deadline: isoDate.optional(),
    comp_min: z.number().nonnegative().optional(),
    comp_max: z.number().nonnegative().optional(),
    comp_unit: z.enum(COMP_UNITS).default("unknown"),
    estimated_hours: z.number().positive().max(100000).optional(),
    required_qualifications: z.array(z.string().max(500)).max(100).optional(),
    preferred_qualifications: z.array(z.string().max(500)).max(100).optional(),
    qualification_gaps: z.array(z.string().max(500)).max(100).optional(),
    required_credentials: z.array(z.string().max(200)).max(50).optional(),
    relocation_required: z.boolean().optional(),
    new_york_eligible: z.enum(["yes", "no", "unknown"]).default("unknown"),
    geographic_eligibility: z.string().max(500).optional(),
    verification_status: z
      .enum(["unverified", "verified", "expired", "fraudulent"])
      .default("unverified"),
    fit_score: z.number().min(0).max(100).optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    next_action: z.string().max(500).optional(),
    evidence: z
      .array(
        z.strictObject({
          url: url.optional(),
          note: z.string().max(2000),
          retrieved_at: isoDate.optional(),
        }),
      )
      .max(20)
      .optional(),
    last_verified_at: isoDate.optional(),
    external_status: z.string().max(100).optional(),
  })
  .refine(
    (r) =>
      r.comp_min === undefined || r.comp_max === undefined || r.comp_min <= r.comp_max,
    {
      message: "comp_min must not exceed comp_max",
      path: ["comp_min"],
    },
  );
export type OpportunityRecord = z.infer<typeof OpportunityRecordSchema>;

export const MAX_RECORDS_PER_IMPORT = 500;

export const ImportRequestSchema = z.strictObject({
  batch: z.strictObject({
    source: z.string().min(1).max(100),
    label: z.string().max(200).optional(),
  }),
  /** Records are validated individually so one bad row cannot sink a batch. */
  records: z.array(z.unknown()).min(1).max(MAX_RECORDS_PER_IMPORT),
});
export type ImportRequest = z.infer<typeof ImportRequestSchema>;
