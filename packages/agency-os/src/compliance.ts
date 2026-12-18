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
