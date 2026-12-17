"use server";

import { redirect } from "next/navigation";

import { actions, importCsv, importFmcsa, type Outcome } from "@/lib/agency";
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
