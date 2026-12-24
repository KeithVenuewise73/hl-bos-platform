/** The local working store, the same pattern the Agency engine uses: one file, replaced atomically. */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { emptyLifecycle, type LifecycleRepository, type LifecycleState } from "./state";

export class FileLifecycleRepository implements LifecycleRepository {
  constructor(private readonly dir: string) {}
  private get file() {
    return path.join(this.dir, "state.json");
  }
  async load(): Promise<LifecycleState> {
    try {
      return {
        ...emptyLifecycle(),
        ...(JSON.parse(await readFile(this.file, "utf8")) as Partial<LifecycleState>),
      };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return emptyLifecycle();
      throw new Error(
        "The product lifecycle file could not be read. It was not changed.",
        { cause: e },
      );
    }
  }
  async save(state: LifecycleState): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(state), "utf8");
    await rename(tmp, this.file);
  }
}
