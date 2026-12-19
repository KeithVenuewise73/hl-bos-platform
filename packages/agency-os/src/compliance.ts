/**
 * The compliance readiness matrix (document 86) as data, so the console can show what blocks outreach where outreach
 * is controlled. This is a work list for qualified counsel. It is not legal advice and nothing here approves anything.
 */
export type Block = "OUTREACH" | "PRICING" | "PROD" | "DATA";

export interface ComplianceItem {
  n: number;
  item: string;
  risk: "H" | "M" | "L";
  counselRequired: boolean;
  engineeringRequired: "yes" | "partly" | "no";
  ownerAloneSufficient: boolean;
  blocks: Block[];
  /** Plain statement of what the build does today. */
  status: string;
}

export const COMPLIANCE_MATRIX: ComplianceItem[] = [
  {
    n: 1,
    item: "CAN-SPAM: sender identity, honest subject, postal address, working opt-out",
    risk: "H",
    counselRequired: true,
    engineeringRequired: "partly",
    ownerAloneSufficient: false,
    blocks: ["OUTREACH"],
    status:
      "Placeholders are required and checked. No live unsubscribe endpoint exists.",
  },
  {
    n: 2,
    item: "State rules on business email and cold outreach",
    risk: "M",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["OUTREACH"],
    status: "Not assessed.",
  },
  {
    n: 3,
    item: "Phone and text outreach (TCPA, do-not-call)",
    risk: "H",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["OUTREACH"],
    status: "Not built. Email drafts only.",
  },
  {
    n: 4,
    item: "Use of personal data from public filings and lists",
    risk: "M",
    counselRequired: true,
    engineeringRequired: "partly",
    ownerAloneSufficient: false,
    blocks: ["DATA"],
    status: "Source and date kept. No retention schedule.",
  },
  {
    n: 5,
    item: "LinkedIn and job-board terms of service",
    risk: "H",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: true,
    blocks: ["DATA"],
    status: "No collector exists. Manual import only.",
  },
  {
    n: 6,
    item: "Terms of AI discovery tools whose exports are imported",
    risk: "M",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["DATA"],
    status: "Imports are labelled by source and treated as unverified claims.",
  },
  {
    n: 7,
    item: "AI-assistance disclosure",
    risk: "L",
    counselRequired: true,
    engineeringRequired: "partly",
    ownerAloneSufficient: false,
    blocks: ["OUTREACH"],
    status: "Every message is human-approved. No disclosure line is added.",
  },
  {
    n: 8,
    item: "Claims review: no savings, safety, guarantee, price or relationship claims",
    risk: "H",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["OUTREACH"],
    status:
      "Drafts with a price, guarantee, unverified claim or uncleared service are rejected. A person still reviews wording.",
  },
  {
    n: 9,
    item: "Driver recruitment: employment advertising and candidate privacy",
    risk: "H",
    counselRequired: true,
    engineeringRequired: "partly",
    ownerAloneSufficient: false,
    blocks: ["OUTREACH", "DATA"],
    status:
      "Candidate data is kept out of the commercial pipeline by design. Not legally reviewed.",
  },
  {
    n: 10,
    item: "Terms and refunds for paid services",
    risk: "H",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["PRICING"],
    status:
      "Proposal terms are placeholders. Offers need payment terms to be approved.",
  },
  {
    n: 11,
    item: "Sending-domain health (SPF, DMARC)",
    risk: "M",
    counselRequired: false,
    engineeringRequired: "yes",
    ownerAloneSufficient: true,
    blocks: ["OUTREACH"],
    status:
      "DMARC missing on four domains, SPF on two. DNS is not changed without approval.",
  },
  {
    n: 12,
    item: "Record retention for opt-outs, consent and history",
    risk: "M",
    counselRequired: true,
    engineeringRequired: "partly",
    ownerAloneSufficient: false,
    blocks: ["OUTREACH", "PROD"],
    status: "Suppression is permanent. No retention policy written.",
  },
  {
    n: 13,
    item: "Driver recruitment fee structure ($500 / $1,000 / $500, employer-paid, nothing charged to drivers) and New York employment-agency licensing (GBL Article 11)",
    risk: "H",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["PRICING", "OUTREACH"],
    status:
      "Offer is on a code-enforced legal hold: it cannot be approved. Research note in docs/agency-os/ny-employment-agency-research.md. Not a legal conclusion.",
  },
  {
    n: 14,
    item: "Managed hosting and managed digital presence subscriptions: auto-renewal, cancellation, uptime, data loss, ownership of site and domain on exit",
    risk: "M",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["PRICING"],
    status:
      "Terms drafted for review in offer-scopes-draft.md. Nothing is hosted today.",
  },
  {
    n: 15,
    item: "Website development: ownership and licence of delivered work, third-party assets, revisions, acceptance",
    risk: "M",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["PRICING"],
    status: "Scope drafted (5 pages, 2 revisions). Terms unwritten.",
  },
  {
    n: 16,
    item: "Sales tax on consulting, website, hosting and subscription services",
    risk: "M",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["PRICING"],
    status: "Not assessed.",
  },
  {
    n: 17,
    item: "Custom-quote offers: master services agreement, statement of work, liability, IP, confidentiality",
    risk: "H",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["PRICING"],
    status: "No templates exist.",
  },
  {
    n: 18,
    item: "AI employees acting for HLG: disclosure to clients and prospects, human sign-off wording, client data sent to an AI vendor",
    risk: "H",
    counselRequired: true,
    engineeringRequired: "partly",
    ownerAloneSufficient: false,
    blocks: ["OUTREACH", "PROD"],
    status:
      "Live AI is off. Budget controls built; disclosure and data-processing terms not written.",
  },
  {
    n: 19,
    item: "Assessment deliverable wording must not read as legal, safety-compliance or regulatory advice",
    risk: "H",
    counselRequired: true,
    engineeringRequired: "partly",
    ownerAloneSufficient: false,
    blocks: ["PRICING"],
    status: "Exclusion stated in the draft scope; deliverable template not built.",
  },
  {
    n: 20,
    item: "Electronic signature and electronic contract records",
    risk: "M",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["PRICING"],
    status: "No signature flow exists.",
  },
  {
    n: 21,
    item: "Online payment collection: provider terms, refunds, chargebacks, receipts (no payment data is stored by us)",
    risk: "M",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["PRICING"],
    status: "No payment feed exists; the billing schema has no live provider.",
  },
  {
    n: 22,
    item: "Public website terms and privacy policy for sites that take intake forms (the HSCS assessment request page has no backend)",
    risk: "M",
    counselRequired: true,
    engineeringRequired: "no",
    ownerAloneSufficient: false,
    blocks: ["PROD"],
    status: "Not written.",
  },
];

export const blockedBy = (b: Block): ComplianceItem[] =>
  COMPLIANCE_MATRIX.filter((i) => i.blocks.includes(b));

// ---------------------------------------------------------------------------------------------------------------------
// Which items apply to which kind of work, so one unresolved question does not stop unrelated work.
// Example: New York employment-agency licensing (item 13) matters to driver recruitment only. It does not block
// selling the $495 assessment, building a website, or emailing a consulting prospect.
// This is a work-sorting aid for counsel, not legal advice. Where it is unclear whether an item applies, it is listed
// as applying (the cautious choice) and noted in docs/agency-os/master/07-compliance-by-service.md for counsel.
// ---------------------------------------------------------------------------------------------------------------------
export const SCOPES = [
  "email_outreach", // any email a person sends to a prospect
  "phone_outreach",
  "sourcing", // collecting prospect data from public sources or lists
  "ai_imports", // importing exports from AI discovery tools
  "all_paid", // anything sold for money
  "online_payment", // collecting payment through a provider
  "intake_form", // a public page that collects a business's details
  "contracts", // agreements signed or accepted electronically
  "assessment",
  "website",
  "hosting",
  "custom_quote",
  "recruitment",
] as const;
export type Scope = (typeof SCOPES)[number];

export const ITEM_SCOPES: Record<number, Scope[]> = {
  1: ["email_outreach"],
  2: ["email_outreach"],
  3: ["phone_outreach"],
  4: ["sourcing", "email_outreach"],
  5: ["sourcing"],
  6: ["ai_imports"],
  7: ["email_outreach"],
  8: ["email_outreach"],
  9: ["recruitment"],
  10: ["all_paid"],
  11: ["email_outreach"],
  12: ["email_outreach", "sourcing"],
  13: ["recruitment"],
  14: ["hosting"],
  15: ["website"],
  16: ["all_paid"],
  17: ["custom_quote"],
  18: ["email_outreach"],
  19: ["assessment"],
  20: ["contracts"],
  21: ["online_payment"],
  22: ["intake_form"],
};

export type ServiceKey =
  | "hscs_assessment"
  | "hscs_consulting_custom"
  | "website"
  | "hosting_basic"
  | "managed_presence"
  | "driver_recruitment"
  | "venuewise_custom"
  | "custom_ai";

/** What must be cleared before a person SELLS and delivers each service (separate from emailing prospects). */
export const SERVICE_SCOPES: Record<ServiceKey, Scope[]> = {
  hscs_assessment: ["all_paid", "assessment", "online_payment", "intake_form"],
  hscs_consulting_custom: ["all_paid", "custom_quote", "contracts"],
  website: ["all_paid", "website", "contracts"],
  hosting_basic: ["all_paid", "hosting", "contracts"],
  managed_presence: ["all_paid", "hosting", "contracts"],
  driver_recruitment: ["all_paid", "recruitment", "contracts", "intake_form"],
  venuewise_custom: ["all_paid", "custom_quote", "contracts"],
  custom_ai: ["all_paid", "custom_quote", "contracts"],
};

export interface Readiness {
  ready: boolean;
  /** Items still open for this scope, with the reason they matter. */
  open: ComplianceItem[];
  /** Items that apply and a reviewer has cleared. */
  cleared: number[];
}

export function readinessFor(
  scopes: readonly Scope[],
  cleared: readonly number[],
): Readiness {
  const applies = COMPLIANCE_MATRIX.filter((i) =>
    (ITEM_SCOPES[i.n] ?? []).some((s) => scopes.includes(s)),
  );
  const open = applies.filter((i) => !cleared.includes(i.n));
  return {
    ready: open.length === 0,
    open,
    cleared: applies.filter((i) => cleared.includes(i.n)).map((i) => i.n),
  };
}

/** Readiness to SELL and deliver one service. An unresolved item for another service does not appear here. */
export const serviceReadiness = (
  service: ServiceKey,
  cleared: readonly number[],
): Readiness => readinessFor(SERVICE_SCOPES[service], cleared);

/** Readiness to email prospects (any service). Recruitment licensing is deliberately not part of this. */
export const emailOutreachReadiness = (cleared: readonly number[]): Readiness =>
  readinessFor(["email_outreach"], cleared);

/** Items an email-sending step needs a reviewer to have cleared. */
export const EMAIL_OUTREACH_ITEMS: number[] = COMPLIANCE_MATRIX.filter((i) =>
  (ITEM_SCOPES[i.n] ?? []).includes("email_outreach"),
).map((i) => i.n);
