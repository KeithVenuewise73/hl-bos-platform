"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import type { DecisionKind } from "@hl-bos/venture-studio/lifecycle";

import { decideOpportunity, runLifecycle } from "@/lib/ventures";

const KINDS: DecisionKind[] = ["approve", "research", "revisions", "defer", "reject"];
const f = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

function back(ok: boolean, message: string, to = "/ventures"): never {
  revalidatePath("/ventures");
  redirect(`${to}?${ok ? "msg" : "err"}=${encodeURIComponent(message)}`);
}

const reason = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong.";

export async function runVenturesAction(): Promise<void> {
  let ok: boolean;
  let message: string;
  try {
    const r = await runLifecycle();
    ok = r.errors.length === 0;
    message = ok
      ? `Done. ${r.productsTotal} products on record, ${r.prospectusesWritten} new prospectuses, ${r.jobs.length} builds processed.`
      : r.errors.join(" ");
  } catch (e) {
    ok = false;
    message = reason(e);
  }
  back(ok, message);
}

export async function decideAction(fd: FormData): Promise<void> {
  const key = f(fd, "key");
  const decision = f(fd, "decision") as DecisionKind;
  let ok = true;
  let message: string;
  try {
    if (!KINDS.includes(decision)) throw new Error("Choose a decision.");
    message = await decideOpportunity({
      key,
      decision,
      prospectusHash: f(fd, "hash"),
      note: f(fd, "note"),
    });
    // An approval starts the build straight away.
    if (decision === "approve") await runLifecycle();
  } catch (e) {
    ok = false;
    message = reason(e);
  }
  back(ok, message, `/ventures/${encodeURIComponent(key)}`);
}
