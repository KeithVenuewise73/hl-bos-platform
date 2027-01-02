import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const version = "0.9.140";
const paths = [
  "packages/ace/src",
  "scripts/bridge.mts",
  "scripts/bridge-wake.mts",
  "scripts/dashboard.mts",
];

export function snapshot(repo, destination) {
  const git = (args) =>
    execFileSync("git", args, { cwd: repo, maxBuffer: 16 * 1024 * 1024 });
  const tree = git(["ls-tree", "-r", "-z", "HEAD", "--", ...paths]).toString();
  let count = 0;
  for (const entry of tree.split("\0").filter(Boolean)) {
    const match = /^(100644|100755) blob ([0-9a-f]+)\t([a-zA-Z0-9_./-]+)$/.exec(entry);
    if (!match) continue;
    const [, , sha, file] = match;
    if (
      !/\.(?:ts|mts|tsx)$/.test(file) ||
      file.split("/").some((part) => part.startsWith("."))
    )
      continue;
    const target = join(destination, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, git(["cat-file", "blob", sha]), { flag: "wx" });
    count++;
  }
  if (!count) throw new Error("No committed Bridge source found.");
  return count;
}

function main() {
  const repo = execFileSync("git", ["rev-parse", "--show-toplevel"], {
    encoding: "utf8",
  }).trim();
  const destination = mkdtempSync(join(tmpdir(), "hlg-bridge-graph-"));
  try {
    const count = snapshot(repo, destination);
    const env = {
      PATH: process.env.PATH,
      SystemRoot: process.env.SystemRoot,
      HOME: destination,
      USERPROFILE: destination,
      TEMP: destination,
      TMP: destination,
      GRAPHIFY_BACKEND: "none",
      GRAPHIFY_QUERY_LOG_DISABLE: "1",
    };
    const options = { cwd: destination, env, encoding: "utf8", timeout: 300_000 };
    const installed = execFileSync("graphify", ["--version"], options).trim();
    if (installed !== "graphify " + version)
      throw new Error("Graphify version is not the reviewed version " + version);
    execFileSync("graphify", ["extract", ".", "--code-only"], {
      ...options,
      stdio: "inherit",
    });
    const output = join(destination, "graphify-out", "graph.json");
    if (!existsSync(output)) throw new Error("Graphify did not produce graph.json.");
    const graph = JSON.parse(readFileSync(output, "utf8"));
    if (!graph.nodes?.length || !graph.links?.length)
      throw new Error("Graphify produced an empty graph.");
    console.log(
      "Local snapshot: " + count + " committed files; results in " + destination,
    );
  } catch (error) {
    rmSync(destination, { recursive: true, force: true });
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
