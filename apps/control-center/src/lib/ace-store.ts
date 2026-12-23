import path from "node:path";

import { FileAceRepository as Repository } from "@hl-bos/ace";

/** The console's own record, in apps/control-center/.data/ace/ (gitignored). */
export class FileAceRepository extends Repository {
  constructor(dir: string = path.join(process.cwd(), ".data", "ace")) {
    super(dir);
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
