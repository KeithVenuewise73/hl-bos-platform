import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { emptyState, type AceState } from "@hl-bos/ace";

/**
 * The AI Collaboration Engine's working record: one JSON file in apps/control-center/.data/ace/ (gitignored). Changes
 * are queued one at a time, so two clicks cannot overwrite each other, and a stale copy is refused at save.
 */
export class FileAceRepository {
  private static queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly dir: string = path.join(process.cwd(), ".data", "ace"),
  ) {}

  private get file() {
    return path.join(this.dir, "state.json");
  }

  async load(): Promise<AceState> {
    try {
      const parsed = JSON.parse(await readFile(this.file, "utf8")) as Partial<AceState>;
      return { ...emptyState(), ...parsed };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return emptyState();
      // Never start over on an unreadable file: that would drop an emergency stop and the history with it.
      throw new Error("The AI team's records could not be read. Nothing was changed.", {
        cause: e,
      });
    }
  }

  async save(state: AceState): Promise<void> {
    const current = (await this.load()).revision;
    if (current !== state.revision)
      throw new Error("Something else changed at the same time. Try again.");
    state.revision++;
    await mkdir(this.dir, { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(state, null, 2), "utf8");
    await rename(tmp, this.file);
  }

  /** Load, change, save, one caller at a time. If the change throws, nothing is written. */
  update<T>(change: (s: AceState) => T | Promise<T>): Promise<T> {
    const run = FileAceRepository.queue.then(async () => {
      const s = await this.load();
      const result = await change(s);
      await this.save(s);
      return result;
    });
    FileAceRepository.queue = run.catch(() => undefined);
    return run;
  }
}

export async function pendingAiDecisions(
  repo = new FileAceRepository(),
): Promise<number> {
  try {
    return (await repo.load()).approvals.filter((a) => a.status === "pending").length;
  } catch {
    // The Command Center itself shows the reading problem in full.
    return 0;
  }
}
