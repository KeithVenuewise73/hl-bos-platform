import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { emptyState, type AgencyRepository, type AgencyState } from "@hl-bos/agency-os";

/**
 * Local working store for the HSCS consulting track: one JSON file in apps/control-center/.data/agency-os/
 * (gitignored, so prospect data never reaches the repository). It is NOT the Agency OS database and holds nothing from
 * production; the same engine will run over the database once its migrations are approved. Writes go to a temporary
 * file first and are renamed into place, so a crash never leaves half a file.
 */
export class FileAgencyRepository implements AgencyRepository {
  constructor(
    private readonly dir: string = path.join(process.cwd(), ".data", "agency-os"),
  ) {}

  private get file() {
    return path.join(this.dir, "state.json");
  }

  async load(): Promise<AgencyState> {
    try {
      const parsed = JSON.parse(
        await readFile(this.file, "utf8"),
      ) as Partial<AgencyState>;
      return { ...emptyState(), ...parsed };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return emptyState();
      throw new Error(
        "The Agency OS working file could not be read. It was not changed.",
        { cause: e },
      );
    }
  }

  async save(state: AgencyState): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(state, null, 2), "utf8");
    await rename(tmp, this.file);
  }
}
