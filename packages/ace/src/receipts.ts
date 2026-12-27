/**
 * Mailbox receipts kept as files in the private repository, written with ordinary git.
 *
 * A claim is a commit that adds a file. GitHub rejects a push that is behind, so of two runs claiming at once only one
 * gets in. Every operation uses its own temporary clone: nothing shared to get out of date or to overwrite.
 */
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import type { Receipt, ReceiptStore } from "./mailbox.ts";

const ATTEMPTS = 3;

export class GitReceipts implements ReceiptStore {
  /** Runs after the commit and before the push. Tests use it to stage a race. */
  beforePush: () => void = () => {};
  private readonly url: string;
  private readonly trailer: string;

  constructor(url: string, trailer = "") {
    this.url = url;
    this.trailer = trailer;
  }

  private git(cwd: string, ...args: string[]) {
    return spawnSync("git", args, { cwd, encoding: "utf8" });
  }

  private must(cwd: string, ...args: string[]): void {
    const r = this.git(cwd, ...args);
    if (r.status !== 0) throw new Error(`git ${args[0]} failed: ${r.stderr.trim()}`);
  }

  private withClone<T>(work: (dir: string) => T): T {
    const dir = mkdtempSync(path.join(tmpdir(), "hlg-bridge-"));
    try {
      this.must(dir, "clone", "--quiet", "--depth", "1", this.url, ".");
      return work(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  private fileIn(dir: string, key: string): string {
    return path.join(dir, "receipts", `${key}.json`);
  }

  list(): Promise<Receipt[]> {
    return new Promise((resolve) =>
      resolve(
        this.withClone((dir) => {
          const folder = path.join(dir, "receipts");
          if (!existsSync(folder)) return [];
          return readdirSync(folder)
            .filter((f) => f.endsWith(".json"))
            .map(
              (f) => JSON.parse(readFileSync(path.join(folder, f), "utf8")) as Receipt,
            );
        }),
      ),
    );
  }

  /** False if a receipt for this key is already there. */
  create(receipt: Receipt): Promise<boolean> {
    return new Promise((resolve) => resolve(this.write(receipt, false)));
  }

  update(receipt: Receipt): Promise<void> {
    return new Promise((resolve) => {
      this.write(receipt, true);
      resolve();
    });
  }

  private write(receipt: Receipt, replace: boolean): boolean {
    let refusal = "";
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const result = this.withClone((dir) => {
        const file = this.fileIn(dir, receipt.key);
        if (existsSync(file) !== replace) return "taken" as const;
        mkdirSync(path.dirname(file), { recursive: true });
        writeFileSync(file, `${JSON.stringify(receipt, null, 2)}\n`);
        this.must(dir, "add", "receipts");
        // The nonce makes every attempt a different commit. Two identical ones would
        // both "push" successfully, and both runs would think they had won.
        const message = [
          `${receipt.key}: ${receipt.status}`,
          `Claim-Nonce: ${randomUUID()}`,
          this.trailer,
        ].filter(Boolean);
        this.must(dir, "commit", "--quiet", ...message.flatMap((m) => ["-m", m]));
        this.beforePush();
        const push = this.git(dir, "push", "--quiet", "origin", "HEAD");
        if (push.status === 0) return "written" as const;
        refusal = push.stderr.trim();
        return "behind" as const;
      });
      if (result === "written") return true;
      if (result === "taken") {
        if (replace) throw new Error(`Nothing has claimed ${receipt.key}.`);
        return false;
      }
    }
    throw new Error(`Could not record ${receipt.key}: ${refusal}`);
  }
}
