import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { tinyPdf } from "../test/pdf.ts";
import { LIMITS, MAX_PARALLEL, readPdfText } from "./pdf-text.ts";

/** A valid one-page PDF whose compressed page stream expands to `mb` megabytes. */
function bomb(mb: number): Buffer {
  const stream = deflateSync(Buffer.alloc(mb * 1024 * 1024, "BT ET\n"));
  const head = [
    "%PDF-1.4",
    "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj",
    "2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj",
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 9 9]/Contents 4 0 R>>endobj",
    `4 0 obj<</Length ${stream.length}/Filter/FlateDecode>>stream\n`,
  ].join("\n");
  return Buffer.concat([
    Buffer.from(head),
    stream,
    Buffer.from("\nendstream endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n"),
  ]);
}

describe("reading a résumé safely", () => {
  it("reads text without consuming the caller's bytes", async () => {
    const pdf = tinyPdf(["Led a team (of nine)"]);
    const size = pdf.length;
    const out = await readPdfText(pdf);
    expect(out).toEqual({ ok: true, text: "Led a team (of nine)" });
    expect(pdf.length).toBe(size);
  });
  it("refuses a broken file", async () => {
    expect(await readPdfText(Buffer.from("%PDF-garbage %%EOF"))).toEqual({
      ok: false,
      reason: "damaged",
    });
  });
  it("says a page with no text has none, as a scan would", async () => {
    expect(await readPdfText(tinyPdf([]))).toEqual({ ok: true, text: null });
  });
  it("stops at the deadline", async () => {
    expect(await readPdfText(tinyPdf(["x"]), { ...LIMITS, timeoutMs: 1 })).toEqual({
      ok: false,
      reason: "too-complex",
    });
  });
  it("stops a small file that expands enormously", async () => {
    const pdf = bomb(600);
    expect(pdf.length).toBeLessThan(5 * 1024 * 1024);
    const started = Date.now();
    const out = await readPdfText(pdf, {
      ...LIMITS,
      memoryGrowthBytes: 200 * 1024 * 1024,
    });
    expect(out).toEqual({ ok: false, reason: "too-complex" });
    expect(Date.now() - started).toBeLessThan(LIMITS.timeoutMs + 5000);
  }, 30_000);
  it("reads only a few files at once", async () => {
    const all = await Promise.all(
      Array.from({ length: MAX_PARALLEL + 1 }, () => readPdfText(tinyPdf(["x"]))),
    );
    expect(all.filter((r) => !r.ok && r.reason === "busy")).toHaveLength(1);
    expect((await readPdfText(tinyPdf(["x"]))).ok).toBe(true);
  });
});
