"use server";

import { redirect } from "next/navigation";

import {
  actions,
  importCsv,
  importFmcsa,
  importRecruits,
  recordHiringCheck,
  type Outcome,
} from "@/lib/agency";
import {
  importDiscovery,
  importManual,
  assistCompany,
  recommendServices,
  researchCompany,
  revenue,
  writeMessage,
} from "@/lib/agency-revenue";
import { aiProvider, pageIo } from "@/lib/agency-runtime";
import { FileAgencyRepository } from "@/lib/agency-store";

/**
 * The HSCS consulting track's buttons. Thin wrappers: the decisions live in packages/agency-os (tested).
 * Nothing here sends a message to anyone. Each button redirects back with a plain-English result.
 */

const repo = () => new FileAgencyRepository();
const f = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

function done(o: Outcome, back: string): never {
  const sep = back.includes("?") ? "&" : "?";
  redirect(`${back}${sep}${o.ok ? "msg" : "err"}=${encodeURIComponent(o.message)}`);
}

export async function importCsvAction(fd: FormData): Promise<void> {
  done(
    await importCsv(repo(), f(fd, "csv"), f(fd, "source"), f(fd, "mode") === "check"),
    "/agency",
  );
}

export async function importRecruitsAction(fd: FormData): Promise<void> {
  const file = fd.get("file");
  if (file instanceof File && file.size > 1_000_000)
    done({ ok: false, message: "That file is over 1 MB." }, "/agency/recruitment");
  const text = file instanceof File && file.size ? await file.text() : f(fd, "csv");
  done(
    await importRecruits(repo(), text, f(fd, "mode") === "check"),
    "/agency/recruitment",
  );
}

export async function recordHiringCheckAction(fd: FormData): Promise<void> {
  done(
    await recordHiringCheck(repo(), f(fd, "dot"), f(fd, "url")),
    "/agency/recruitment",
  );
}

export async function importFmcsaAction(fd: FormData): Promise<void> {
  done(
    await importFmcsa(
      repo(),
      {
        state: f(fd, "state"),
        min: Number(f(fd, "min")),
        max: Number(f(fd, "max")),
        rows: Number(f(fd, "rows")),
      },
      f(fd, "mode") === "check",
    ),
    "/agency",
  );
}

export async function settingsAction(fd: FormData): Promise<void> {
  done(
    await actions.settings(repo(), {
      senderName: f(fd, "senderName"),
      senderTitle: f(fd, "senderTitle"),
      postalAddress: f(fd, "postalAddress"),
    }),
    "/agency",
  );
}

export async function claimAction(fd: FormData): Promise<void> {
  done(await actions.claim(repo(), f(fd, "company")), "/agency/prospects");
}
export async function notFitAction(fd: FormData): Promise<void> {
  done(
    await actions.notFit(repo(), f(fd, "company"), f(fd, "why")),
    "/agency/prospects",
  );
}
export async function verifyAction(fd: FormData): Promise<void> {
  done(
    await actions.verify(repo(), f(fd, "company"), Number(f(fd, "fact")), f(fd, "url")),
    "/agency/prospects",
  );
}
export async function draftAction(fd: FormData): Promise<void> {
  done(
    await actions.draft(repo(), f(fd, "company"), f(fd, "contact")),
    "/agency/drafts",
  );
}
export async function approveAction(fd: FormData): Promise<void> {
  done(await actions.decide(repo(), f(fd, "draft"), true), "/agency/drafts");
}
export async function rejectAction(fd: FormData): Promise<void> {
  done(
    await actions.decide(repo(), f(fd, "draft"), false, f(fd, "why")),
    "/agency/drafts",
  );
}
export async function sentAction(fd: FormData): Promise<void> {
  done(
    await actions.sent(
      repo(),
      f(fd, "draft"),
      Number(f(fd, "days")) || 5,
      f(fd, "note"),
    ),
    "/agency/drafts",
  );
}
export async function unsubscribeAction(fd: FormData): Promise<void> {
  done(
    await actions.unsubscribe(repo(), f(fd, "email"), f(fd, "why")),
    "/agency/drafts",
  );
}
export async function replyAction(fd: FormData): Promise<void> {
  done(await actions.reply(repo(), f(fd, "company"), f(fd, "text")), "/agency/drafts");
}
export async function followDoneAction(fd: FormData): Promise<void> {
  done(await actions.followDone(repo(), f(fd, "id")), "/agency");
}

const all = (fd: FormData) =>
  Object.fromEntries(
    [...fd.entries()].filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;

export async function importManualAction(fd: FormData): Promise<void> {
  done(await importManual(repo(), all(fd), f(fd, "mode") === "check"), "/agency");
}
export async function importDiscoveryAction(fd: FormData): Promise<void> {
  const file = fd.get("file");
  const text =
    file instanceof File && file.size > 0 && file.size <= 5_000_000
      ? await file.text()
      : f(fd, "text");
  done(
    await importDiscovery(
      repo(),
      text,
      f(fd, "format") === "csv" ? "csv" : "json",
      f(fd, "mode") === "check",
    ),
    "/agency",
  );
}
export async function researchAction(fd: FormData): Promise<void> {
  done(await researchCompany(repo(), f(fd, "company"), pageIo()), "/agency/prospects");
}
export async function recommendAction(fd: FormData): Promise<void> {
  done(
    await recommendServices(repo(), f(fd, "company"), await aiProvider()),
    "/agency/prospects",
  );
}
export async function writeAction(fd: FormData): Promise<void> {
  done(
    await writeMessage(
      repo(),
      f(fd, "company"),
      f(fd, "contact"),
      f(fd, "kind"),
      f(fd, "ai") === "on" ? await aiProvider() : undefined,
    ),
    "/agency/drafts",
  );
}
export async function overrideAction(fd: FormData): Promise<void> {
  done(
    await revenue.override(
      repo(),
      f(fd, "company"),
      f(fd, "priority"),
      f(fd, "reason"),
    ),
    "/agency/prospects",
  );
}
export async function evidenceAction(fd: FormData): Promise<void> {
  done(
    await revenue.evidence(repo(), {
      companyId: f(fd, "company"),
      area: f(fd, "area"),
      statement: f(fd, "statement"),
      sourceUrl: f(fd, "url"),
    }),
    "/agency/prospects",
  );
}
export async function contactAction(fd: FormData): Promise<void> {
  done(
    await revenue.contact(repo(), {
      companyId: f(fd, "company"),
      fullName: f(fd, "name"),
      roleTitle: f(fd, "role"),
      email: f(fd, "email"),
      source: f(fd, "source"),
      sourceUrl: f(fd, "url"),
    }),
    "/agency/prospects",
  );
}
export async function confirmRoleAction(fd: FormData): Promise<void> {
  done(
    await revenue.confirmRole(repo(), f(fd, "contact"), f(fd, "url")),
    "/agency/prospects",
  );
}
export async function opportunityAction(fd: FormData): Promise<void> {
  done(
    await revenue.opportunity(repo(), {
      companyId: f(fd, "company"),
      pipeline: f(fd, "pipeline"),
      service: f(fd, "service"),
    }),
    "/agency/pipeline",
  );
}
export async function stageAction(fd: FormData): Promise<void> {
  done(
    await revenue.stage(repo(), f(fd, "opp"), f(fd, "to"), f(fd, "reason")),
    "/agency/pipeline",
  );
}
export async function valueAction(fd: FormData): Promise<void> {
  done(
    await revenue.value(repo(), f(fd, "opp"), f(fd, "dollars"), f(fd, "probability")),
    "/agency/pipeline",
  );
}
export async function addLineAction(fd: FormData): Promise<void> {
  const v: Record<string, string> = {};
  for (const k of [
    "opp",
    "service",
    "quantity",
    "oneTime",
    "monthly",
    "months",
    "placement",
    "commission",
    "assumptions",
    "probability",
    "expectedClose",
  ])
    v[k] = f(fd, k);
  done(await revenue.addLine(repo(), v), "/agency/pipeline");
}
export async function clearLinesAction(fd: FormData): Promise<void> {
  done(await revenue.clearLines(repo(), f(fd, "opp")), "/agency/pipeline");
}
export async function moneyAction(fd: FormData): Promise<void> {
  done(
    await revenue.money(repo(), {
      opportunityId: f(fd, "opp"),
      kind: f(fd, "kind"),
      billing: f(fd, "billing"),
      dollars: f(fd, "dollars"),
      platform: f(fd, "platform"),
      ref: f(fd, "ref"),
    }),
    "/agency/pipeline",
  );
}
export async function proposalAction(fd: FormData): Promise<void> {
  done(
    await revenue.proposal(repo(), {
      opportunityId: f(fd, "opp"),
      title: f(fd, "title"),
      serviceId: f(fd, "service"),
      description: f(fd, "description"),
      dollars: f(fd, "dollars"),
      billing: f(fd, "billing"),
    }),
    "/agency/pipeline",
  );
}
export async function proposalStepAction(fd: FormData): Promise<void> {
  const id = f(fd, "proposal");
  const step = f(fd, "step");
  const o =
    step === "approve"
      ? await revenue.approveProposal(repo(), id)
      : step === "sent"
        ? await revenue.sentProposal(repo(), id)
        : step === "accept"
          ? await revenue.acceptProposal(repo(), id)
          : await revenue.declineProposal(repo(), id, f(fd, "reason"));
  done(o, "/agency/pipeline");
}
export async function revenueSettingsAction(fd: FormData): Promise<void> {
  done(await revenue.settings(repo(), all(fd)), "/agency/settings");
}

export async function offerSaveAction(fd: FormData): Promise<void> {
  done(await revenue.offerSave(repo(), f(fd, "offer"), all(fd)), "/agency/catalog");
}
export async function offerApproveAction(fd: FormData): Promise<void> {
  done(await revenue.offerApprove(repo(), f(fd, "offer")), "/agency/catalog");
}
export async function offerRevokeAction(fd: FormData): Promise<void> {
  done(await revenue.offerRevoke(repo(), f(fd, "offer")), "/agency/catalog");
}
export async function assistAction(fd: FormData): Promise<void> {
  done(
    await assistCompany(repo(), f(fd, "company"), f(fd, "kind"), await aiProvider()),
    "/agency/prospects",
  );
}
