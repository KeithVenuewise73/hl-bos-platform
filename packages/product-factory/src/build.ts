/**
 * Builds every format into a directory:  tsx src/build.ts <out-dir>
 * PDF pages are rendered with an already-installed Playwright Chromium
 * (resolved through NODE_PATH); it is deliberately not a dependency.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

import { appHtml } from "./app";
import { fillablePdf } from "./fillable";
import { coverSizeIn, TRIM } from "./kdp";
import { setMediaBox } from "./mediabox";
import { coverHtml, interiorHtml, interiorPages } from "./print";

interface PdfPage {
  setContent(html: string): Promise<void>;
  pdf(options: Record<string, unknown>): Promise<unknown>;
  evaluate<T>(script: string): Promise<T>;
}
interface Browser {
  newPage(): Promise<PdfPage>;
  close(): Promise<void>;
}

const out = process.argv[2];
if (!out) throw new Error("usage: tsx src/build.ts <out-dir>");
const { chromium } = createRequire(import.meta.url)("playwright") as {
  chromium: { launch(): Promise<Browser> };
};

await mkdir(out, { recursive: true });
await writeFile(join(out, "dvir-fillable.pdf"), fillablePdf());
await writeFile(join(out, "dvir-app.html"), appHtml());

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent(interiorHtml());
  const clipped = await page.evaluate<number>(
    "[...document.querySelectorAll('.body')].filter(b => b.scrollHeight > b.clientHeight + 1).length",
  );
  if (clipped) throw new Error(`${clipped} interior pages overflow`);
  await page.pdf({
    path: join(out, "dvir-interior-6x9.pdf"),
    width: `${TRIM.widthIn}in`,
    height: `${TRIM.heightIn}in`,
    printBackground: true,
  });
  const cover = coverSizeIn(interiorPages().length);
  await page.setContent(coverHtml());
  const coverPath = join(out, "dvir-cover.pdf");
  await page.pdf({
    path: coverPath,
    width: `${cover.width}in`,
    height: `${cover.height}in`,
    printBackground: true,
    pageRanges: "1",
  });
  // Chromium rounds the page to whole pixels; restore the exact KDP size.
  const size = { width: cover.width * 72, height: cover.height * 72 };
  await writeFile(coverPath, setMediaBox(await readFile(coverPath), size));
} finally {
  await browser.close();
}
console.log(
  `Built ${interiorPages().length}-page interior and 3 other files in ${out}`,
);
