"use server";

import { redirect } from "next/navigation";

import { aceActions, importInbox, writePacket, type Outcome } from "@/lib/ace";
import { FileAceRepository } from "@/lib/ace-store";
import { REPO_ROOT } from "@/lib/shell";

/** The AI Command Center's buttons. The rules live in packages/ace (tested). Nothing here calls an AI service. */

const repo = () => new FileAceRepository();
const f = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

function done(o: Outcome): never {
  redirect(`/ace?${o.ok ? "msg" : "err"}=${encodeURIComponent(o.message)}`);
}

export async function stopAction(fd: FormData): Promise<void> {
  done(await aceActions.stop(repo(), f(fd, "reason")));
}
export async function resumeAction(): Promise<void> {
  done(await aceActions.resume(repo()));
}
export async function pilotAction(): Promise<void> {
  done(await aceActions.pilot(repo()));
}
export async function initiativeAction(fd: FormData): Promise<void> {
  done(
    await aceActions.initiative(
      repo(),
      f(fd, "name"),
      f(fd, "product"),
      f(fd, "division"),
    ),
  );
}
export async function decideAction(fd: FormData): Promise<void> {
  done(
    await aceActions.decide(
      repo(),
      f(fd, "id"),
      f(fd, "choice") === "approve",
      f(fd, "reason"),
    ),
  );
}
export async function assignAction(fd: FormData): Promise<void> {
  done(await aceActions.assign(repo(), f(fd, "id")));
}
export async function unblockAction(fd: FormData): Promise<void> {
  done(await aceActions.unblock(repo(), f(fd, "id"), f(fd, "answer")));
}
export async function cancelAction(fd: FormData): Promise<void> {
  done(await aceActions.cancel(repo(), f(fd, "id")));
}
export async function vendorAction(fd: FormData): Promise<void> {
  done(await aceActions.vendor(repo(), f(fd, "role"), f(fd, "vendor")));
}
export async function replyAction(fd: FormData): Promise<void> {
  done(await aceActions.reply(repo(), f(fd, "reply")));
}
export async function packetAction(fd: FormData): Promise<void> {
  done(await writePacket(repo(), REPO_ROOT, f(fd, "id")));
}
export async function employeeAction(fd: FormData): Promise<void> {
  done(await aceActions.employee(repo(), f(fd, "id"), f(fd, "active") === "1"));
}
export async function startWorkAction(fd: FormData): Promise<void> {
  done(await aceActions.startWork(repo(), f(fd, "id"), f(fd, "workflow")));
}
export async function inboxAction(): Promise<void> {
  done(await importInbox(repo(), REPO_ROOT));
}
