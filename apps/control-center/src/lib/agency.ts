// No "server-only" and no file system here: the repository is injected, so the logic is tested directly (agency.test.ts).
import { randomUUID } from "node:crypto";

import {
  applyImport,
  chunk,
  claimCompany,
  completeFollowUp,
  createDraft,
  decideDraft,
  disqualify,
  importRecruitCsv,
  loadFmcsa,
  logReply,
  markSent,
  parseProspectCsv,
  prepareForSending,
  recordUnsubscribe,
  scoreAll,
  verifyFact,
  verifyHiring,
  type AgencyRepository,
  type AgencyState,
  type Ctx,
  type ImportReport,
} from "@hl-bos/agency-os";

/** The console is single-user and local; every action it records is by the CEO. */
export const ACTOR = "keith";

export const makeCtx = (now: () => Date = () => new Date()): Ctx => ({
  now,
  newId: () => randomUUID(),
  actor: ACTOR,
});

export interface Outcome {
  ok: boolean;
  message: string;
}

/** Load, change, save. If the change throws, nothing is written and the reason is returned in plain words. */
export async function run(
  repo: AgencyRepository,
  change: (s: AgencyState, c: Ctx) => string,
): Promise<Outcome> {
  try {
    const s = await repo.load();
    const message = change(s, makeCtx());
    await repo.save(s);
    return { ok: true, message };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof Error ? e.message : "Something went wrong.",
    };
  }
}

const lookalikes = (r: ImportReport) => {
  const d = r.possibleDuplicates ?? [];
  return d.length
    ? ` Check for duplicates, nothing was merged: ${d.slice(0, 5).join("; ")}${d.length > 5 ? `; and ${d.length - 5} more` : ""}.`
    : "";
};

const describe = (r: ImportReport, dry: boolean) =>
  `${dry ? "Check only, nothing saved. " : ""}${r.created} new compan${r.created === 1 ? "y" : "ies"}, ${r.matchedExisting} already on file, ` +
  `${r.skipped} skipped, ${r.contactsAdded} contacts added${r.contactsSuppressed ? `, ${r.contactsSuppressed} skipped as unsubscribed` : ""}.${lookalikes(r)}`;

export function importCsv(
  repo: AgencyRepository,
  text: string,
  source: string,
  dry: boolean,
): Promise<Outcome> {
  return run(repo, (s, c) => {
    const label =
      source
        .trim()
        .replace(/[^A-Za-z0-9 /+._#-]/g, "")
        .slice(0, 60) || "csv_import";
    const parsed = parseProspectCsv(text, label, c.now().toISOString().slice(0, 10));
    if (!parsed.rows.length)
      throw new Error(parsed.skipped[0]?.reason ?? "Nothing to import.");
    const work: AgencyState = dry ? structuredClone(s) : s;
    let tot: ImportReport | undefined;
    for (const part of chunk(parsed.rows)) {
      const r = applyImport(work, part, label, c);
      tot = tot
        ? {
            created: tot.created + r.created,
            matchedExisting: tot.matchedExisting + r.matchedExisting,
            skipped: tot.skipped + r.skipped,
            contactsAdded: tot.contactsAdded + r.contactsAdded,
            contactsSuppressed: tot.contactsSuppressed + r.contactsSuppressed,
            factsAdded: tot.factsAdded + r.factsAdded,
            possibleDuplicates: [
              ...(tot.possibleDuplicates ?? []),
              ...(r.possibleDuplicates ?? []),
            ],
          }
        : r;
    }
    if (!dry) scoreAll(s, c.now());
    const notes = [
      parsed.skipped.length
        ? `Skipped rows: ${parsed.skipped
            .slice(0, 5)
            .map((x) => `line ${x.line} (${x.reason})`)
            .join("; ")}.`
        : "",
      parsed.ignoredColumns.length
        ? `Columns not used: ${parsed.ignoredColumns.join(", ")}.`
        : "",
    ].filter(Boolean);
    return [describe(tot!, dry), ...notes].join(" ");
  });
}

/** Load the recruitment research queue. Nothing is contacted and nothing is marked verified. */
export function importRecruits(
  repo: AgencyRepository,
  text: string,
  dry: boolean,
): Promise<Outcome> {
  return run(repo, (s, c) => {
    const work: AgencyState = dry ? structuredClone(s) : s;
    const r = importRecruitCsv(work, text, c);
    const notes = [
      r.skipped.length
        ? ` Skipped: ${r.skipped
            .slice(0, 5)
            .map((x) => `line ${x.line} (${x.reason})`)
            .join("; ")}.`
        : "",
      r.possibleDuplicates.length
        ? ` Check for duplicates, nothing was merged: ${r.possibleDuplicates.slice(0, 5).join("; ")}.`
        : "",
      r.heldElsewhere.length
        ? ` ${r.heldElsewhere.length} already belong to another division and stay there.`
        : "",
      r.ignoredColumns.length
        ? ` Columns not used: ${r.ignoredColumns.join(", ")}.`
        : "",
    ].join("");
    return `${dry ? "Check only, nothing saved. " : ""}${r.added} carriers added to the queue, ${r.alreadyQueued} already in it.${notes}`;
  });
}

export function recordHiringCheck(
  repo: AgencyRepository,
  dotNumber: string,
  url: string,
): Promise<Outcome> {
  return run(repo, (s, c) => {
    const rec = Object.values(s.recruiting ?? {}).find(
      (r) => r.dotNumber === dotNumber.trim(),
    );
    if (!rec) throw new Error("No carrier in the queue has that DOT number.");
    verifyHiring(s, rec.companyId, url.trim(), c);
    return "Recorded. The carrier now shows as hiring checked.";
  });
}

export function importFmcsa(
  repo: AgencyRepository,
  q: { state: string; min: number; max: number; rows: number },
  dry: boolean,
): Promise<Outcome> {
  return (async () => {
    let fetched;
    try {
      fetched = await loadFmcsa(
        { state: q.state.toUpperCase(), minPowerUnits: q.min, maxPowerUnits: q.max },
        { maxRows: Math.min(Math.max(q.rows, 1), 1000) },
        new Date().toISOString().slice(0, 10),
      );
    } catch (e) {
      return {
        ok: false,
        message: e instanceof Error ? e.message : "The FMCSA lookup failed.",
      };
    }
    if (!fetched.rows.length)
      return {
        ok: true,
        message: "The FMCSA service returned no carriers for that search.",
      };
    return run(repo, (s, c) => {
      const work: AgencyState = dry ? structuredClone(s) : s;
      const r = applyImport(work, fetched.rows, "fmcsa_census", c);
      if (!dry) scoreAll(s, c.now());
      return `${describe(r, dry)} From the public FMCSA census (${fetched.rows.length} read${fetched.unreadable ? `, ${fetched.unreadable} unreadable` : ""}). Everything imported is marked inferred.`;
    });
  })();
}

export const actions = {
  claim: (repo: AgencyRepository, companyId: string) =>
    run(
      repo,
      (s, c) => (
        claimCompany(s, companyId, "hscs_consulting", c),
        "Claimed for HSCS consulting."
      ),
    ),
  notFit: (repo: AgencyRepository, companyId: string, why: string) =>
    run(repo, (s, c) => (disqualify(s, companyId, why, c), "Marked not a fit.")),
  verify: (repo: AgencyRepository, companyId: string, i: number, url: string) =>
    run(
      repo,
      (s, c) => (
        verifyFact(s, companyId, i, url, c),
        scoreAll(s, c.now()),
        "Fact verified."
      ),
    ),
  draft: (repo: AgencyRepository, companyId: string, contactId: string) =>
    run(repo, (s, c) => {
      if (!s.companies.find((x) => x.id === companyId)?.claimedBy)
        claimCompany(s, companyId, "hscs_consulting", c);
      createDraft(s, { companyId, contactId }, c);
      return "Draft created. It is waiting for your approval and nothing has been sent.";
    }),
  decide: (repo: AgencyRepository, id: string, approve: boolean, why?: string) =>
    run(
      repo,
      (s, c) => (
        decideDraft(s, id, approve, c, why),
        approve
          ? "Approved. It has not been sent; prepare it to send from your own mailbox."
          : "Rejected."
      ),
    ),
  sent: (repo: AgencyRepository, id: string, days: number, note: string) =>
    run(
      repo,
      (s, c) => (
        markSent(s, id, days, c, note),
        `Recorded as sent. A follow-up is set for ${days} days from now.`
      ),
    ),
  unsubscribe: (repo: AgencyRepository, email: string, why: string) =>
    run(
      repo,
      (s, c) => (
        recordUnsubscribe(s, email, why, c),
        "Added to the do-not-contact list. Any waiting message to them was rejected."
      ),
    ),
  reply: (repo: AgencyRepository, companyId: string, text: string) =>
    run(repo, (s, c) => (logReply(s, companyId, text, c), "Reply recorded.")),
  followDone: (repo: AgencyRepository, id: string) =>
    run(repo, (s, c) => (completeFollowUp(s, id, c), "Follow-up done.")),
  settings: (
    repo: AgencyRepository,
    v: { senderName: string; senderTitle: string; postalAddress: string },
  ) =>
    run(repo, (s) => {
      s.settings = {
        ...s.settings, // keep AI, caps and legal clearances; only the sender details change
        senderName: v.senderName.trim().slice(0, 80),
        senderTitle: v.senderTitle.trim().slice(0, 120),
        postalAddress: v.postalAddress.trim().slice(0, 300),
      };
      return "Sender details saved.";
    }),
};

export async function prepared(
  repo: AgencyRepository,
  id: string,
): Promise<{ to: string; subject: string; body: string } | { error: string }> {
  try {
    return prepareForSending(await repo.load(), id);
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Could not prepare this message.",
    };
  }
}
