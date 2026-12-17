import type { Company, Contact, Fact } from "./types.ts";

export const TEMPLATE_ID = "hscs-assessment-intro-0.1-UNREVIEWED";
export const REQUIRED_PLACEHOLDERS = [
  "{{unsubscribe_link}}",
  "{{postal_address}}",
] as const;

export interface ComposeInput {
  company: Company;
  contact: Contact;
  senderName: string;
  senderTitle: string;
}

/**
 * Words that assert something about the company. A draft may only say such a thing if a VERIFIED fact backs it, so the
 * first message to an imported (inferred-only) prospect stays general. A person can add specifics after verifying a fact.
 */
const CLAIM_PATTERNS = [
  /\b\d[\d,]*\s*(trucks?|power units|vehicles|drivers|employees|locations|warehouses)\b/i,
  /\b(revenue of|growing fast|expanded|expanding|acquired|layoffs?|recently (won|lost|opened|hired))\b/i,
];

export function composeIntro(i: ComposeInput): {
  subject: string;
  body: string;
  template: string;
} {
  const first = i.contact.fullName?.split(/\s+/)[0];
  const verified = i.company.facts.filter((f) => f.kind === "verified" && f.sourceUrl);
  const line = verified[0] ? `\n${sentenceFrom(verified[0])}\n` : "";
  const body = [
    `Hello ${first ? titleCase(first) : "there"},`,
    "",
    `I'm ${i.senderName}, ${i.senderTitle}. I have spent my career running transportation and distribution operations, and I now offer a short, evidence-based operations assessment: a scored view of where an operation is losing money and a prioritized list of what to fix first.`,
    line,
    `I thought it could be useful to ${i.company.legalName}. The assessment is $495, paid before it starts, and you keep the report. If you would like a one-page outline of what it covers, reply and I will send it.`,
    "",
    i.senderName,
    i.senderTitle,
    "{{postal_address}}",
    "",
    "If you would rather not hear from me again, {{unsubscribe_link}}.",
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
  return {
    subject: `Operations assessment for ${i.company.legalName}`.slice(0, 200),
    body,
    template: TEMPLATE_ID,
  };
}

function sentenceFrom(f: Fact): string {
  return `${f.statement.replace(/\.$/, "")}.`;
}

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

export interface DraftCheck {
  ok: boolean;
  problems: string[];
}

/**
 * The gate every draft passes, whoever or whatever wrote it (a person, the template, or an AI writer later).
 * Mirrors agency.create_draft and adds the rule that unverified claims cannot appear.
 */
export function checkDraft(
  subject: string,
  body: string,
  company: Company,
): DraftCheck {
  const problems: string[] = [];
  if (!subject.trim() || subject.length > 200)
    problems.push("The subject is required and must be 200 characters or fewer.");
  if (body.length > 10000)
    problems.push("The message is too long (10,000 characters).");
  for (const p of REQUIRED_PLACEHOLDERS)
    if (!body.includes(p))
      problems.push(
        `The message must contain ${p} (CAN-SPAM requires an opt-out and a postal address).`,
      );
  const verifiedText = company.facts
    .filter((f) => f.kind === "verified" && f.sourceUrl)
    .map((f) => f.statement)
    .join(" \n ");
  for (const re of CLAIM_PATTERNS) {
    const m = body.match(re);
    if (m && !verifiedText.toLowerCase().includes(m[0].toLowerCase()))
      problems.push(
        `The message states "${m[0]}" about the company, but no verified fact with a source backs it.`,
      );
  }
  return { ok: problems.length === 0, problems };
}

/** Fill the placeholders for a message Keith will send by hand. Refuses until a postal address is on file. */
export function renderForSending(
  body: string,
  s: { postalAddress?: string },
  unsubscribeText = "reply with the word UNSUBSCRIBE and I will remove you the same day",
): string {
  const addr = s.postalAddress?.trim();
  if (!addr)
    throw new Error(
      "Add the sender's postal address in settings first. A commercial email must carry one.",
    );
  return body
    .replaceAll("{{postal_address}}", addr)
    .replaceAll("{{unsubscribe_link}}", unsubscribeText);
}
