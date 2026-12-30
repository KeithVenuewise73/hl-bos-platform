// The Revenue Center's console logic for H6-H14. No "server-only" and no file system: the repository, the AI provider
// and the web client are injected, so all of it is tested directly (agency-revenue.test.ts).
import { timingSafeEqual } from "node:crypto";

import {
  MAX_DISCOVERY_BATCH,
  OUTREACH_KINDS,
  ASSIST_KINDS,
  ASSIST_LABEL,
  assist,
  type AssistKind,
  SERVICES,
  acceptProposal,
  addContact,
  addEvidence,
  allowedServices,
  approveProposal,
  approveOffer,
  editOffer,
  revokeOffer,
  buildProposal,
  composeWithAi,
  createDraft,
  createOpportunity,
  declineProposal,
  extractJson,
  importDiscoveries,
  markProposalSent,
  moveStage,
  overridePriority,
  parseDiscoveryCsv,
  parseDiscoveryJson,
  recommend,
  recordRevenue,
  recruitmentHold,
  resolveConfig,
  runAi,
  runResearch,
  scoreAll,
  setOpportunityLines,
  setValue,
  dollars,
  validateAiRecommendations,
  verifyContactRole,
  claimCompany,
  type AgencyRepository,
  type AgencyState,
  type AiProvider,
  type BillingKind,
  type LineInput,
  type OutreachKind,
  type PageIo,
  type Priority,
  type ProposalLine,
  type RevenueKind,
  type Stage,
} from "@hl-bos/agency-os";

import { makeCtx, run, type Outcome } from "./agency.ts";

const today = () => new Date().toISOString().slice(0, 10);

export function importDiscovery(
  repo: AgencyRepository,
  text: string,
  format: "json" | "csv",
  dry: boolean,
): Promise<Outcome> {
  return run(repo, (s, c) => {
    const p =
      format === "json"
        ? parseDiscoveryJson(text, today())
        : parseDiscoveryCsv(text, today());
    const bad = p.rejected
      .slice(0, 5)
      .map((r) => `record ${r.index + 1}: ${r.errors.join(" ")}`)
      .join(" ");
    if (!p.records.length) throw new Error(bad || "No records found.");
    const work: AgencyState = dry ? structuredClone(s) : s;
    const r = importDiscoveries(work, p.records, c);
    if (!dry) scoreAll(s, c.now());
    return `${dry ? "Check only, nothing saved. " : ""}${r.created} new ${r.created === 1 ? "company" : "companies"}, ${r.matchedExisting} already on file, ${r.opportunitiesCreated} ${r.opportunitiesCreated === 1 ? "opportunity" : "opportunities"} opened (${r.opportunitiesExisting} already open), ${r.contactsAdded} ${r.contactsAdded === 1 ? "contact" : "contacts"} added.${p.rejected.length ? ` ${p.rejected.length} record(s) refused: ${bad}` : ""}`;
  });
}

/** One discovery typed by hand. It goes through exactly the same checks as a file. */
export function importManual(
  repo: AgencyRepository,
  v: Record<string, string>,
  dry: boolean,
): Promise<Outcome> {
  const g = (k: string) => (v[k] ?? "").trim();
  const rec = {
    source: g("source"),
    sourceType: g("sourceType") || "manual",
    ...(g("sourceUrl") ? { sourceUrl: g("sourceUrl") } : {}),
    discoveredAt: g("discoveredAt"),
    ...(g("verifiedAt") ? { verifiedAt: g("verifiedAt") } : {}),
    pipeline: g("pipeline"),
    verification: g("verification"),
    company: {
      legalName: g("company"),
      website: g("website"),
      city: g("city"),
      region: g("state"),
      identifiers: g("dot")
        ? [{ kind: "dot_number", value: g("dot").replace(/\D/g, "") }]
        : [],
    },
    contacts:
      g("contactName") || g("contactEmail")
        ? [
            {
              fullName: g("contactName"),
              roleTitle: g("contactTitle"),
              email: g("contactEmail"),
            },
          ]
        : [],
    businessNeeds: g("need") ? [g("need")] : [],
    suggestedProducts: g("product") ? [g("product")] : [],
    facts: g("evidence")
      ? [
          {
            area: g("area") || "other",
            statement: g("evidence"),
            sourceUrl: g("evidenceUrl"),
          },
        ]
      : [],
  };
  return importDiscovery(repo, JSON.stringify([rec]), "json", dry);
}

export interface IngestResult {
  status: number;
  body: { ok: boolean; message: string };
}

/**
 * Authenticated API ingestion. The caller must send `Authorization: Bearer <token>` matching the token saved in the
 * console's .env.local. With no token configured the endpoint refuses everything, and a mismatch reveals nothing.
 */
export async function ingestApi(
  repo: AgencyRepository,
  authHeader: string | null,
  expected: string | undefined,
  body: string,
): Promise<IngestResult> {
  if (!expected || expected.length < 24)
    return {
      status: 503,
      body: {
        ok: false,
        message: "API ingestion is switched off: no ingestion token is configured.",
      },
    };
  const got = (authHeader ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(got);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b))
    return { status: 401, body: { ok: false, message: "Not authorised." } };
  if (body.length > 5_000_000)
    return {
      status: 413,
      body: {
        ok: false,
        message: `Too large. At most ${MAX_DISCOVERY_BATCH} records per request.`,
      },
    };
  const o = await importDiscovery(repo, body, "json", false);
  return { status: o.ok ? 200 : 422, body: o };
}

export const assistCompany = (
  repo: AgencyRepository,
  companyId: string,
  kind: string,
  provider: AiProvider | undefined,
) =>
  (async (): Promise<Outcome> => {
    try {
      if (!(ASSIST_KINDS as readonly string[]).includes(kind))
        throw new Error("Choose a kind of note.");
      const s = await repo.load();
      const r = await assist(
        s,
        provider,
        companyId,
        kind as AssistKind,
        new Date(),
        SERVICES.map((x) => x.name),
      );
      await repo.save(s);
      return {
        ok: true,
        message: `${ASSIST_LABEL[kind as AssistKind]} prepared ${r.by === "ai" ? "by the AI, checked against the recorded facts" : `from the template (${r.reason ?? "AI not used"})`}. It is advisory and changes nothing else.`,
      };
    } catch (e) {
      return {
        ok: false,
        message: e instanceof Error ? e.message : "Could not prepare the note.",
      };
    }
  })();

export const researchCompany = (
  repo: AgencyRepository,
  companyId: string,
  io: PageIo,
) =>
  (async (): Promise<Outcome> => {
    try {
      const s = await repo.load();
      const n = await runResearch(s, companyId, io, makeCtx());
      scoreAll(s, new Date());
      await repo.save(s);
      return {
        ok: true,
        message: n
          ? `${n} new public-source finding(s) recorded as inferred, each with its link.`
          : "Nothing new found on the company's website.",
      };
    } catch (e) {
      return {
        ok: false,
        message: e instanceof Error ? e.message : "Research failed.",
      };
    }
  })();

const RECOMMEND_SYSTEM = [
  "You recommend which of a fixed list of services could help a company, using ONLY the numbered facts provided.",
  "Cite the fact numbers that support each recommendation. Do not recommend a service without a cited fact. Do not invent facts, prices or outcomes.",
  'Reply with JSON only: {"recommendations":[{"serviceId":string,"reason":string,"evidence":[number]}]}.',
].join(" ");

/** Recommend services: AI when it is on and its answer validates, otherwise the rules. The reason is shown either way. */
export function recommendServices(
  repo: AgencyRepository,
  companyId: string,
  provider: AiProvider | undefined,
): Promise<Outcome> {
  return (async () => {
    try {
      const s = await repo.load();
      const co = s.companies.find((x) => x.id === companyId);
      if (!co) throw new Error("That company does not exist.");
      const prompt = JSON.stringify({
        company: co.legalName,
        facts: co.facts.map((f, i) => ({
          n: i,
          area: f.area,
          kind: f.kind,
          statement: f.statement,
        })),
        services: SERVICES.map((x) => ({
          serviceId: x.id,
          name: x.name,
          description: x.pitch,
        })),
      });
      const r = await runAi(
        s,
        provider,
        { purpose: "recommend", system: RECOMMEND_SYSTEM, prompt },
        (text) => {
          const v = validateAiRecommendations(s, co, extractJson(text));
          if (!v.length) throw new Error("no valid recommendation");
          return v;
        },
        () => recommend(s, co),
        new Date(),
      );
      co.recommendations = r.value;
      await repo.save(s);
      return {
        ok: true,
        message: `${r.value.length} recommendation(s) from ${r.by === "ai" ? "the AI, checked against the recorded facts" : `the rules (${r.reason})`}. Nothing is advertised to the company.`,
      };
    } catch (e) {
      return {
        ok: false,
        message: e instanceof Error ? e.message : "Could not recommend.",
      };
    }
  })();
}

/** Write a message with the AI writer (or the template when AI is off or its text fails the gate). Needs approval after. */
export function writeMessage(
  repo: AgencyRepository,
  companyId: string,
  contactId: string,
  kind: string,
  provider: AiProvider | undefined,
): Promise<Outcome> {
  return (async () => {
    try {
      if (!(OUTREACH_KINDS as readonly string[]).includes(kind))
        throw new Error("Unknown message type.");
      const s = await repo.load();
      const c = makeCtx();
      const co = s.companies.find((x) => x.id === companyId);
      const ct = s.contacts.find((x) => x.id === contactId);
      if (!co || !ct) throw new Error("That company or contact does not exist.");
      if (!co.claimedBy) claimCompany(s, companyId, "hscs_consulting", c);
      const st = s.settings ?? {};
      const out = await composeWithAi(
        s,
        provider,
        {
          company: co,
          contact: ct,
          kind: kind as OutreachKind,
          allowed: allowedServices(s),
          senderName: st.senderName ?? "Keith Herman",
          senderTitle: st.senderTitle ?? "founder of Herman Supply Chain Solutions",
        },
        c.now(),
      );
      createDraft(
        s,
        {
          companyId,
          contactId,
          kind: kind as OutreachKind,
          subject: out.value.subject,
          body: out.value.body,
          template: out.value.template,
          writer: out.value.writer,
        },
        c,
      );
      await repo.save(s);
      return {
        ok: true,
        message: `Draft written by ${out.by === "ai" ? "the AI" : `the template (${out.reason})`}. It is waiting for your approval; nothing has been sent.`,
      };
    } catch (e) {
      return {
        ok: false,
        message: e instanceof Error ? e.message : "Could not write the message.",
      };
    }
  })();
}

const num = (v: string) => (v.trim() === "" ? undefined : Number(v));

export const revenue = {
  offerSave: (repo: AgencyRepository, id: string, v: Record<string, string>) =>
    run(repo, (s, c) => {
      const comps: { id: string; amountCents?: number; from?: boolean }[] = [];
      for (const k of Object.keys(v)) {
        if (!k.startsWith("price_")) continue;
        const cid = k.slice(6);
        const raw = (v[k] ?? "").trim();
        comps.push({
          id: cid,
          ...(raw ? { amountCents: Math.round(Number(raw) * 100) } : {}),
          from: v[`from_${cid}`] === "on",
        });
      }
      editOffer(s, id, { components: comps, paymentTerms: v["terms"] ?? "" }, c);
      return "Saved. The offer is provisional again until you approve it.";
    }),
  offerApprove: (repo: AgencyRepository, id: string) =>
    run(repo, (s, c) => {
      approveOffer(s, id, c.actor, c);
      return "Approved for proposals in this environment. Nothing is activated in production and no message may quote it.";
    }),
  offerRevoke: (repo: AgencyRepository, id: string) =>
    run(repo, (s, c) => (revokeOffer(s, id, c), "Approval withdrawn.")),
  override: (repo: AgencyRepository, id: string, priority: string, reason: string) =>
    run(
      repo,
      (s, c) => (
        overridePriority(
          s,
          id,
          priority === "auto" ? null : (priority as Priority),
          reason,
          c.actor,
          c.now(),
        ),
        "Priority updated."
      ),
    ),
  evidence: (
    repo: AgencyRepository,
    v: { companyId: string; area: string; statement: string; sourceUrl: string },
  ) =>
    run(
      repo,
      (s, c) => (
        addEvidence(
          s,
          {
            ...v,
            ...(v.sourceUrl ? {} : { sourceUrl: "" }),
            source: "manual research",
          },
          c,
        ),
        scoreAll(s, c.now()),
        "Evidence recorded as inferred."
      ),
    ),
  contact: (
    repo: AgencyRepository,
    v: {
      companyId: string;
      fullName: string;
      roleTitle: string;
      email: string;
      source: string;
      sourceUrl: string;
    },
  ) =>
    run(
      repo,
      (s, c) => (
        addContact(
          s,
          {
            companyId: v.companyId,
            fullName: v.fullName,
            roleTitle: v.roleTitle,
            email: v.email,
            source: v.source,
            ...(v.sourceUrl ? { sourceUrl: v.sourceUrl } : {}),
          },
          c,
        ),
        scoreAll(s, c.now()),
        "Contact added."
      ),
    ),
  confirmRole: (repo: AgencyRepository, contactId: string, url: string) =>
    run(
      repo,
      (s, c) => (
        verifyContactRole(s, contactId, url, c),
        "Role confirmed from a public source."
      ),
    ),
  opportunity: (
    repo: AgencyRepository,
    v: { companyId: string; pipeline: string; service: string },
  ) =>
    run(
      repo,
      (s, c) => (
        createOpportunity(
          s,
          {
            companyId: v.companyId,
            pipeline: v.pipeline,
            ...(v.service ? { service: v.service } : {}),
          },
          c,
        ),
        "Opportunity opened at Discovered."
      ),
    ),
  stage: (repo: AgencyRepository, id: string, to: string, reason: string) =>
    run(repo, (s, c) => (moveStage(s, id, to as Stage, c, reason), "Stage updated.")),
  value: (repo: AgencyRepository, id: string, dollars: string, probability: string) =>
    run(repo, (s, c) => {
      const d = num(dollars);
      const p = num(probability);
      setValue(
        s,
        id,
        d === undefined ? undefined : Math.round(d * 100),
        p === undefined ? undefined : p / 100,
        c,
      );
      scoreAll(s, c.now());
      return "Value saved. It is an estimate, not a quotation.";
    }),
  /** Add one line to an opportunity's structured estimate. Blank money fields stay unknown. */
  addLine: (repo: AgencyRepository, v: Record<string, string>) =>
    run(repo, (s, c) => {
      const o = s.opportunities?.find((x) => x.id === v["opp"]);
      if (!o) throw new Error("That opportunity does not exist.");
      const cents = (k: string) => {
        const d = num(v[k] ?? "");
        return d === undefined ? undefined : Math.round(d * 100);
      };
      const whole = (k: string) => {
        const d = num(v[k] ?? "");
        return d === undefined ? undefined : d;
      };
      const prob = num(v["probability"] ?? "");
      const next: LineInput = {
        serviceId: v["service"] ?? "",
        quantity: whole("quantity") ?? 1,
        assumptions: (v["assumptions"] ?? "").split(/\n|;/),
        ...(cents("oneTime") !== undefined ? { oneTimeCents: cents("oneTime")! } : {}),
        ...(cents("monthly") !== undefined
          ? { recurringMonthlyCents: cents("monthly")! }
          : {}),
        ...(whole("months") !== undefined ? { recurringMonths: whole("months")! } : {}),
        ...(cents("placement") !== undefined
          ? { placementCents: cents("placement")! }
          : {}),
        ...(cents("commission") !== undefined
          ? { commissionCents: cents("commission")! }
          : {}),
      };
      const existing: LineInput[] = (o.lines ?? []).map((l) => ({
        serviceId: l.serviceId,
        quantity: l.quantity,
        assumptions: l.assumptions,
        evidence: l.evidence,
        ...(l.oneTimeCents !== undefined ? { oneTimeCents: l.oneTimeCents } : {}),
        ...(l.recurringMonthlyCents !== undefined
          ? { recurringMonthlyCents: l.recurringMonthlyCents }
          : {}),
        ...(l.recurringMonths !== undefined
          ? { recurringMonths: l.recurringMonths }
          : {}),
        ...(l.placementCents !== undefined ? { placementCents: l.placementCents } : {}),
        ...(l.commissionCents !== undefined
          ? { commissionCents: l.commissionCents }
          : {}),
      }));
      const close = (v["expectedClose"] ?? "").trim();
      const val = setOpportunityLines(
        s,
        o.id,
        [...existing, next],
        {
          ...(prob !== undefined ? { probability: prob / 100 } : {}),
          ...(close ? { expectedClose: close } : {}),
        },
        c,
      );
      scoreAll(s, c.now());
      return val.estimatedCents === undefined
        ? "Line saved. Its value is unknown, so the opportunity still has no estimate."
        : `Line saved. Estimate is now ${dollars(val.estimatedCents)}. It is an estimate, not a quotation.`;
    }),
  clearLines: (repo: AgencyRepository, id: string) =>
    run(repo, (s, c) => {
      const o = s.opportunities?.find((x) => x.id === id);
      if (!o) throw new Error("That opportunity does not exist.");
      setOpportunityLines(s, id, [], {}, c);
      delete o.valueBasis;
      scoreAll(s, c.now());
      return "Estimate cleared. The value is unknown again.";
    }),
  money: (
    repo: AgencyRepository,
    v: {
      opportunityId: string;
      kind: string;
      billing: string;
      dollars: string;
      platform: string;
      ref: string;
    },
  ) =>
    run(repo, (s, c) => {
      // No money is recorded for recruitment while its offer is on legal hold.
      const opp = s.opportunities?.find((x) => x.id === v.opportunityId);
      const hold =
        opp?.pipeline === "hscs_driver_recruitment" ||
        v.platform === "driver_recruitment"
          ? recruitmentHold(s)
          : undefined;
      if (hold) throw new Error(`Recruitment is on legal hold: ${hold}`);
      recordRevenue(
        s,
        {
          opportunityId: v.opportunityId,
          kind: v.kind as RevenueKind,
          billing: v.billing as BillingKind,
          amountCents: Math.round(Number(v.dollars) * 100),
          platform: v.platform,
          ref: v.ref,
        },
        c,
      );
      return "Revenue recorded.";
    }),
  proposal: (
    repo: AgencyRepository,
    v: {
      opportunityId: string;
      title: string;
      serviceId: string;
      description: string;
      dollars: string;
      billing: string;
    },
  ) =>
    run(repo, (s, c) => {
      const line: ProposalLine = {
        serviceId: v.serviceId,
        description: v.description,
        amountCents: Math.round(Number(v.dollars) * 100),
        billing: v.billing as BillingKind,
      };
      buildProposal(
        s,
        {
          opportunityId: v.opportunityId,
          title: v.title,
          lines: [line],
          preparedBy: s.settings?.senderName ?? "Keith Herman",
        },
        c,
      );
      return "Proposal drafted. It needs your approval and cannot be approved while it prices an uncleared service.";
    }),
  approveProposal: (repo: AgencyRepository, id: string) =>
    run(repo, (s, c) => (approveProposal(s, id, c), "Proposal approved.")),
  sentProposal: (repo: AgencyRepository, id: string) =>
    run(repo, (s, c) => (markProposalSent(s, id, c), "Recorded as sent.")),
  acceptProposal: (repo: AgencyRepository, id: string) =>
    run(
      repo,
      (s, c) => (
        acceptProposal(s, id, "agency_os", c),
        "Accepted: contracted revenue recorded and the deal closed as won."
      ),
    ),
  declineProposal: (repo: AgencyRepository, id: string, why: string) =>
    run(repo, (s, c) => (declineProposal(s, id, why, c), "Recorded as lost.")),
  settings: (repo: AgencyRepository, v: Record<string, string>) =>
    run(repo, (s) => {
      const n = (k: string) => Number(v[k]);
      const scoring = resolveConfig({
        weights: {
          need: n("w_need"),
          pain: n("w_pain"),
          alignment: n("w_alignment"),
          profile: n("w_profile"),
          revenue: n("w_revenue"),
          access: n("w_access"),
          geo: n("w_geo"),
        },
        ...(v["targetValue"]
          ? { targetValueCents: Math.round(n("targetValue") * 100) }
          : {}),
        highPriority: n("highPriority"),
        mediumPriority: n("mediumPriority"),
        minCompleteness: n("minCompleteness"),
        targetStates: (v["targetStates"] ?? "").split(/[ ,]+/),
      });
      const ai = {
        enabled: v["aiEnabled"] === "on",
        dailyCalls: n("aiCalls"),
        dailyCostCents: Math.round(n("aiDollars") * 100),
        inputCentsPerMTok: Math.round(n("aiIn") * 100),
        outputCentsPerMTok: Math.round(n("aiOut") * 100),
        model: (v["aiModel"] ?? "").trim() || "claude-haiku-5-5",
        maxOutputTokens: 900,
      };
      if (
        [
          ai.dailyCalls,
          ai.dailyCostCents,
          ai.inputCentsPerMTok,
          ai.outputCentsPerMTok,
        ].some((x) => !Number.isFinite(x) || x < 0)
      )
        throw new Error("AI limits and prices must be numbers of zero or more.");
      const cleared = SERVICES.filter((x) => v[`clear_${x.id}`] === "on").map(
        (x) => x.id,
      );
      s.settings = {
        ...(s.settings ?? {}),
        scoring,
        ai,
        outreachServices: cleared,
        dailySendLimit: Math.max(1, Math.floor(n("dailySendLimit")) || 10),
      };
      scoreAll(s, new Date());
      return "Settings saved and every company re-scored.";
    }),
};
