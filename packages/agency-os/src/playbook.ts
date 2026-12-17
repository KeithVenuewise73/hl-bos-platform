import { rankContacts } from "./people.ts";
import { SERVICES, advertisable, recommend } from "./services.ts";
import type { AgencyState, Company, Fact } from "./types.ts";

import type { Known } from "./research.ts";

export interface Finding {
  text: string;
  known: "verified" | "inferred";
  source?: string;
  url?: string;
  date?: string;
}

export interface PlaybookAnswer {
  question: string;
  known: Known;
  findings: Finding[];
  /** What to do when the answer is unknown or only inferred. Never a claim about the company. */
  gap?: string;
}

export interface ServiceReview {
  serviceId: string;
  name: string;
  /** "supported" = at least one recorded fact points to it. "no_evidence" is NOT "does not need it". */
  status: "supported" | "no_evidence";
  known: Known;
  reason: string;
  /** Whether the service may be named in outreach today. Provisional services are not. */
  advertisable: boolean;
}

export interface Playbook {
  companyId: string;
  legalName: string;
  generatedAt: string;
  answers: PlaybookAnswer[];
  serviceReview: ServiceReview[];
  /** Questions to open the first conversation with. Questions, never claims. */
  conversationFocus: string[];
}

const toFinding = (f: Fact): Finding => ({
  text: f.statement,
  known: f.kind === "verified" ? "verified" : "inferred",
  ...(f.source ? { source: f.source } : {}),
  ...(f.sourceUrl ? { url: f.sourceUrl } : {}),
  ...(f.sourceDate ? { date: f.sourceDate } : {}),
});

function answer(
  company: Company,
  question: string,
  areas: string[],
  gap: string,
): PlaybookAnswer {
  const findings = company.facts.filter((f) => areas.includes(f.area)).map(toFinding);
  const known: Known = !findings.length
    ? "unknown"
    : findings.some((f) => f.known === "verified")
      ? "verified"
      : "inferred";
  return {
    question,
    known,
    findings,
    ...(known !== "verified" ? { gap } : {}),
  };
}

/**
 * The structured business review: nine questions answered only from recorded facts. Each answer says whether it is
 * verified, inferred or unknown, and what is still to find out. Every HLG service category is looked at; a category with
 * no recorded fact says "no evidence", which is not the same as "does not need it". Pure: it changes nothing and calls
 * no AI.
 */
export function buildPlaybook(
  state: AgencyState,
  companyId: string,
  now: Date,
): Playbook {
  const company = state.companies.find((c) => c.id === companyId);
  if (!company) throw new Error("Unknown company.");
  const answers: PlaybookAnswer[] = [
    answer(
      company,
      "What does the company do?",
      ["vertical", "service", "website"],
      "Read the company website and its public filings.",
    ),
    answer(
      company,
      "What markets does it serve?",
      ["location", "service"],
      "Look for service area, customers and lanes on its public pages.",
    ),
    answer(
      company,
      "What operational challenges can be verified?",
      ["pain", "review", "inefficiency"],
      "Nothing here is a finding until a public source confirms it. Treat inferred items as questions to ask.",
    ),
    answer(
      company,
      "What technology does it currently use?",
      ["technology", "technology_change"],
      "Ask, or look for job postings and vendor pages that name its systems.",
    ),
    answer(
      company,
      "Is it hiring drivers or operational personnel?",
      ["hiring", "vacancy"],
      "Check its careers page and public job boards.",
    ),
    answer(
      company,
      "Is it experiencing expansion or organizational change?",
      ["expansion", "announcement", "contract", "trigger"],
      "Search recent announcements, contract awards and leadership changes.",
    ),
  ];

  const recs = recommend(state, company);
  const serviceReview: ServiceReview[] = SERVICES.map((s) => {
    const r = recs.find((x) => x.serviceId === s.id);
    return r
      ? {
          serviceId: s.id,
          name: s.name,
          status: "supported",
          known: r.confidence,
          reason: r.reason,
          advertisable: advertisable(state, s.id),
        }
      : {
          serviceId: s.id,
          name: s.name,
          status: "no_evidence",
          known: "unknown",
          reason:
            "No recorded fact points to this service. This is not a finding that it is not needed.",
          advertisable: advertisable(state, s.id),
        };
  });
  const supported = serviceReview.filter((s) => s.status === "supported");
  answers.push({
    question: "What services could HLG provide?",
    known: !supported.length
      ? "unknown"
      : supported.some((s) => s.known === "verified")
        ? "verified"
        : "inferred",
    findings: supported.map((s) => ({
      text: `${s.name}: ${s.reason}`,
      known: s.known === "verified" ? "verified" : "inferred",
    })),
    ...(supported.length
      ? {}
      : { gap: "Research the company further before recommending anything." }),
  });

  const ranked = rankContacts(state.contacts.filter((c) => c.companyId === companyId));
  const top = ranked[0];
  answers.push({
    question: "Who is the appropriate decision-maker?",
    known: !top ? "unknown" : top.contact.roleVerified ? "verified" : "inferred",
    findings: ranked.slice(0, 3).map((r) => ({
      text: `${r.contact.fullName ?? "Name not recorded"}${r.contact.roleTitle ? `, ${r.contact.roleTitle}` : ""} (${r.note})`,
      known: r.contact.roleVerified ? "verified" : "inferred",
    })),
    ...(top?.contact.roleVerified
      ? {}
      : {
          gap: "Confirm the person's role from a public source before relying on it.",
        }),
  });

  const focus: string[] = [];
  const first = (qs: string[]) => answers.find((a) => qs.includes(a.question));
  for (const [q, ask] of [
    [
      "Is it hiring drivers or operational personnel?",
      "How is driver hiring and retention going right now?",
    ],
    [
      "Is it experiencing expansion or organizational change?",
      "What is changing in the operation, and what would make it easier to handle?",
    ],
    [
      "What operational challenges can be verified?",
      "Which parts of daily operations take the most effort?",
    ],
    [
      "What technology does it currently use?",
      "How are dispatch, driver paperwork and maintenance tracked today?",
    ],
  ] as const) {
    const a = first([q]);
    if (a && a.known !== "unknown") focus.push(ask);
  }
  if (!focus.length)
    focus.push(
      "Not enough is known to focus the conversation. Research first; do not guess.",
    );

  return {
    companyId,
    legalName: company.legalName,
    generatedAt: now.toISOString(),
    answers,
    serviceReview,
    conversationFocus: focus,
  };
}

/** Discovery-call talking points. Facts are quoted with their status; unknowns become questions. Not for sending. */
export function talkingPoints(pb: Playbook): string[] {
  const out: string[] = [];
  for (const a of pb.answers) {
    if (a.known === "verified")
      out.push(
        `${a.question} Confirmed: ${a.findings
          .filter((f) => f.known === "verified")
          .map((f) => f.text)
          .join("; ")}`,
      );
    else if (a.known === "inferred")
      out.push(
        `${a.question} Unconfirmed, ask rather than assert: ${a.findings.map((f) => f.text).join("; ")}`,
      );
    else out.push(`${a.question} Unknown. Ask.`);
  }
  return out;
}

/** A one-page brief for a meeting. Says what must not be said. Not for sending. */
export function meetingBrief(pb: Playbook): string {
  const lines: string[] = [`Meeting brief: ${pb.legalName}`, ""];
  const bucket = (k: Known, title: string) => {
    const xs = pb.answers.filter((a) => a.known === k);
    if (!xs.length) return;
    lines.push(title);
    for (const a of xs)
      lines.push(
        `- ${a.question} ${a.findings.map((f) => f.text).join("; ") || (a.gap ?? "")}`,
      );
    lines.push("");
  };
  bucket("verified", "Verified (safe to refer to):");
  bucket("inferred", "Inferred (confirm before relying on it):");
  bucket("unknown", "Unknown (ask):");
  lines.push("Services to discuss:");
  const ok = pb.serviceReview.filter((s) => s.status === "supported");
  if (!ok.length) lines.push("- None supported by recorded facts yet.");
  for (const s of ok)
    lines.push(
      `- ${s.name} (${s.known}${s.advertisable ? "" : "; internal only, not cleared for outreach and no price to be quoted"})`,
    );
  lines.push("", "Open with:", ...pb.conversationFocus.map((f) => `- ${f}`));
  lines.push(
    "",
    "Do not: state a price, claim savings or a problem the company has not confirmed, or imply an existing relationship.",
  );
  return lines.join("\n");
}
