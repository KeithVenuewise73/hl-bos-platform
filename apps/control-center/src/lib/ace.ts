// The repository and folders are injected, so this is tested directly (ace.test.ts).
import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  assign,
  assignVendor,
  cancel,
  createInitiative,
  decide,
  deliverAssignments,
  emergencyStop,
  exportPacket,
  importReply,
  PERSON,
  resume,
  ROLE_KEYS,
  runPilot,
  setEmployeeActive,
  startWorkflow,
  unblock,
  type AceState,
  type Ctx,
  type RoleKey,
  type Vendor,
} from "@hl-bos/ace";

import type { FileAceRepository } from "./ace-store";

export const makeCtx = (now: () => Date = () => new Date()): Ctx => ({
  now,
  newId: () => randomUUID(),
});

export interface Outcome {
  ok: boolean;
  message: string;
}

const attempt = async (work: () => Promise<string>): Promise<Outcome> => {
  try {
    return { ok: true, message: await work() };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof Error ? e.message : "Something went wrong.",
    };
  }
};

const change = (repo: FileAceRepository, f: (s: AceState, c: Ctx) => string) =>
  attempt(() => repo.update((s) => f(s, makeCtx())));

export const aceActions = {
  stop: (repo: FileAceRepository, reason: string) =>
    change(repo, (s, c) => {
      emergencyStop(s, PERSON, reason.trim() || "Stopped from the console", c);
      return "Emergency stop is on. No AI work can start or continue until you resume.";
    }),
  resume: (repo: FileAceRepository) =>
    change(repo, (s, c) => (resume(s, PERSON, c), "Resumed.")),
  pilot: (repo: FileAceRepository) =>
    change(repo, (s, c) => {
      runPilot(s, c);
      return "The pilot is on record. One decision is waiting for you, and one review is waiting for ChatGPT.";
    }),
  initiative: (
    repo: FileAceRepository,
    name: string,
    productKey: string,
    division: string,
  ) =>
    change(repo, (s, c) => {
      const clean = name.trim().slice(0, 80);
      if (!clean) throw new Error("Give the initiative a name.");
      const key = clean.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const venture = productKey.startsWith("venture:")
        ? productKey.slice("venture:".length)
        : "";
      createInitiative(
        s,
        PERSON,
        {
          ...(venture ? { ventureKey: venture, productKey: venture } : {}),
          key,
          name: clean,
          division: division.trim() || "Software Ventures",
          ...(productKey && !venture ? { productKey } : {}),
        },
        c,
      );
      return `${clean}: the steps are on record. Building and launching wait for your approval.`;
    }),
  decide: (repo: FileAceRepository, id: string, approve: boolean, why: string) =>
    change(repo, (s, c) => {
      decide(s, PERSON, id, approve, why, c);
      return approve
        ? "Approved. Nothing has been deployed, sent or paid: it can now be assigned."
        : "Rejected.";
    }),
  assign: (repo: FileAceRepository, id: string) =>
    change(repo, (s, c) => {
      assign(
        s,
        "ceo",
        id,
        { channel: "console", provenance: "Assigned in the local console" },
        c,
      );
      return "Assigned. Get its packet to hand it to the AI.";
    }),
  unblock: (repo: FileAceRepository, id: string, answer: string) =>
    change(repo, (s, c) => {
      if (!answer.trim()) throw new Error("Write the answer first.");
      unblock(s, PERSON, id, answer.trim(), c);
      return "Sent back to work.";
    }),
  cancel: (repo: FileAceRepository, id: string) =>
    change(
      repo,
      (s, c) => (cancel(s, PERSON, id, "Cancelled by Keith", c), "Cancelled."),
    ),
  vendor: (repo: FileAceRepository, role: string, vendor: string) =>
    change(repo, (s, c) => {
      if (
        !ROLE_KEYS.includes(role as RoleKey) ||
        !["openai", "anthropic"].includes(vendor)
      )
        throw new Error("Unknown role or provider.");
      assignVendor(s, PERSON, role as RoleKey, vendor as Vendor, c);
      return "Provider changed.";
    }),
  employee: (repo: FileAceRepository, id: string, active: boolean) =>
    change(repo, (s, c) => {
      setEmployeeActive(s, PERSON, id, active, c);
      return active ? "Switched on." : "Switched off.";
    }),
  startWork: (repo: FileAceRepository, id: string, workflow: string) =>
    change(repo, (s, c) => {
      const t = startWorkflow(s, PERSON, id, workflow, c);
      deliverAssignments(s, c);
      return t.status === "assigned"
        ? "Assigned. No AI is connected here, so use its packet to hand it over."
        : `Already on record: ${t.status.replaceAll("_", " ")}.`;
    }),
  reply: (repo: FileAceRepository, text: string) =>
    change(repo, (s, c) =>
      importReply(
        s,
        text.replace(/\r\n/g, "\n"),
        "Pasted into the console by Keith",
        c,
      ) === "duplicate"
        ? "That reply was already recorded. Nothing changed."
        : "Reply recorded.",
    ),
};

/** Writes the packet into the repository's outbox, ready for Send to GitHub. */
export const writePacket = (repo: FileAceRepository, root: string, taskId: string) =>
  attempt(async () => {
    const p = exportPacket(await repo.load(), taskId);
    const dir = path.join(root, "docs", "ai-collaboration", "outbox");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, p.name), p.markdown, "utf8");
    return `Packet saved as docs/ai-collaboration/outbox/${p.name}. It is not on GitHub until you send it.`;
  });

/** Reads replies a provider's own GitHub tool left in the inbox. Importing the same file again changes nothing. */
export const importInbox = (repo: FileAceRepository, root: string) =>
  attempt(async () => {
    const dir = path.join(root, "docs", "ai-collaboration", "inbox");
    const names = (await readdir(dir).catch(() => [] as string[]))
      .filter((n) => n.endsWith(".md") && n !== "README.md")
      .sort();
    let imported = 0;
    const refused: string[] = [];
    for (const n of names) {
      const text = (await readFile(path.join(dir, n), "utf8")).replace(/\r\n/g, "\n");
      try {
        const r = await repo.update((s) =>
          importReply(s, text, `Read from inbox file ${n}`, makeCtx()),
        );
        if (r === "imported") imported++;
      } catch (e) {
        refused.push(`${n}: ${e instanceof Error ? e.message : "not usable"}`);
      }
    }
    if (refused.length)
      throw new Error(`${imported} imported. Not imported: ${refused.join("; ")}`);
    return names.length
      ? `${imported} new repl${imported === 1 ? "y" : "ies"} imported.`
      : "The inbox is empty.";
  });
