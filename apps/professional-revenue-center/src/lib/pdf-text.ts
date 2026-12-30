/**
 * Reads the text of a PDF in a separate thread with hard limits, so a hostile or broken
 * file cannot hang or exhaust the server: a deadline, a JavaScript heap cap, a ceiling on
 * process memory growth (decompressed streams live outside the heap) and a cap on how
 * many files are read at once.
 */
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";

export interface Limits {
  timeoutMs: number;
  heapMb: number;
  memoryGrowthBytes: number;
  maxPages: number;
  maxText: number;
}
export const LIMITS: Limits = {
  timeoutMs: 10_000,
  heapMb: 192,
  memoryGrowthBytes: 384 * 1024 * 1024,
  maxPages: 15,
  maxText: 60_000,
};
export const MAX_PARALLEL = 2;

export type Extraction =
  | { ok: true; text: string | null }
  | { ok: false; reason: "encrypted" | "damaged" | "too-complex" | "busy" };

const WORKER = `
const { parentPort, workerData: w } = require("node:worker_threads");
(async () => {
  const lib = await import(w.lib);
  const open = lib.getDocumentProxy ?? lib.default.getDocumentProxy;
  const doc = await open(w.bytes);
  const lines = [];
  let size = 0;
  for (let n = 1; n <= Math.min(doc.numPages, w.maxPages) && size < w.maxText; n++) {
    const page = await (await doc.getPage(n)).getTextContent();
    const line = page.items.map((i) => ("str" in i ? i.str + (i.hasEOL ? "\\n" : "") : "")).join("");
    lines.push(line);
    size += line.length;
  }
  parentPort.postMessage({ text: lines.join("\\n").replaceAll("\\0", "").slice(0, w.maxText).trim() });
})().catch((e) => parentPort.postMessage({ error: String(e && e.name) }));
`;

function library(): string {
  // The server runs from the app folder; tests may run from the repository root.
  for (const from of [path.join(process.cwd(), "package.json"), import.meta.url])
    try {
      return pathToFileURL(createRequire(from).resolve("unpdf")).href;
    } catch {
      /* try the next place */
    }
  throw new Error("unpdf is not installed");
}

let running = 0;

export async function readPdfText(
  bytes: Uint8Array,
  limits: Limits = LIMITS,
): Promise<Extraction> {
  if (running >= MAX_PARALLEL) return { ok: false, reason: "busy" };
  running++;
  try {
    // A missing library is a server fault and must surface, not read as a bad file.
    const lib = library();
    return await new Promise<Extraction>((resolve) => {
      const before = process.memoryUsage.rss();
      // A copy: the parser takes ownership of the buffer it is given.
      const worker = new Worker(WORKER, {
        eval: true,
        workerData: {
          lib,
          bytes: new Uint8Array(bytes),
          maxPages: limits.maxPages,
          maxText: limits.maxText,
        },
        resourceLimits: { maxOldGenerationSizeMb: limits.heapMb },
        stderr: true,
        stdout: true,
      });
      let settled = false;
      const finish = (result: Extraction) => {
        if (settled) return;
        settled = true;
        clearTimeout(deadline);
        clearInterval(watch);
        void worker.terminate().then(() => resolve(result));
      };
      const tooMuch: Extraction = { ok: false, reason: "too-complex" };
      const deadline = setTimeout(() => finish(tooMuch), limits.timeoutMs);
      const watch = setInterval(() => {
        if (process.memoryUsage.rss() - before > limits.memoryGrowthBytes)
          finish(tooMuch);
      }, 25);
      worker.on("message", (m: { text?: string; error?: string }) => {
        if (m.error === undefined) finish({ ok: true, text: m.text || null });
        else
          finish({
            ok: false,
            reason: m.error === "PasswordException" ? "encrypted" : "damaged",
          });
      });
      // Out of heap arrives here.
      worker.on("error", () => finish(tooMuch));
      worker.on("exit", () => finish(tooMuch));
    });
  } finally {
    running--;
  }
}
