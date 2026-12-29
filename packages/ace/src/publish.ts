/** Regenerates one page inside a private repository from a data file beside it, with ordinary git. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/** The line that changes on every run. A page differing only there is left alone. */
const STAMP = /^Content as of .*$/m;

export function publishPage(
  url: string,
  source: string,
  page: string,
  build: (data: string) => string,
  trailer = "",
): "published" | "unchanged" {
  const dir = mkdtempSync(path.join(tmpdir(), "hlg-page-"));
  const git = (...args: string[]) => {
    const r = spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`git ${args[0]} failed: ${r.stderr.trim()}`);
    return r.stdout;
  };
  try {
    git("clone", "--quiet", "--depth", "1", url, ".");
    const from = path.join(dir, source);
    if (!existsSync(from)) throw new Error(`${source} is not in the repository.`);
    const next = build(readFileSync(from, "utf8"));
    const to = path.join(dir, page);
    const before = existsSync(to) ? readFileSync(to, "utf8") : "";
    if (before.replace(STAMP, "") === next.replace(STAMP, "")) return "unchanged";
    writeFileSync(to, next);
    git("add", page);
    git(
      "commit",
      "--quiet",
      "-m",
      `Regenerate ${page}`,
      ...(trailer ? ["-m", trailer] : []),
    );
    // A push that is behind fails loudly; the next run regenerates.
    git("push", "--quiet", "origin", "HEAD");
    return "published";
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
