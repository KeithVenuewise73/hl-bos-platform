import { describe, expect, it } from "vitest";

import { appHtml } from "./app";
import { INSPECTION_ITEMS, PRODUCT } from "./content";
import { fillablePdf, wrap } from "./fillable";
import { coverSizeIn, minGutterIn, printCostUsd, royaltyUsd } from "./kdp";
import { setMediaBox } from "./mediabox";
import { coverHtml, interiorHtml, interiorPages, MARGINS } from "./print";

describe("content", () => {
  it("has the eleven items of 49 CFR 396.11 in every format", () => {
    expect(INSPECTION_ITEMS).toHaveLength(11);
    const pdf = Buffer.from(fillablePdf()).toString("latin1");
    for (const item of INSPECTION_ITEMS) {
      expect(interiorHtml()).toContain(item);
      expect(appHtml()).toContain(item);
      expect(pdf).toContain(item);
    }
  });
});

describe("KDP arithmetic", () => {
  it("applies the flat and per-page print costs", () => {
    expect(printCostUsd(100)).toBe(2.3);
    expect(printCostUsd(300)).toBe(4.6);
    expect(() => printCostUsd(23)).toThrow(RangeError);
  });

  it("switches royalty rate at $9.99", () => {
    expect(royaltyUsd(9.99, 100)).toBe(3.69);
    expect(royaltyUsd(8.99, 100)).toBe(2.2);
  });

  it("sizes the cover from the page count", () => {
    expect(coverSizeIn(100).width).toBeCloseTo(12.4752, 4);
    expect(coverSizeIn(100).height).toBe(9.25);
  });
});

describe("print interior", () => {
  it("stays in the flat print-cost band with legal margins", () => {
    const pages = interiorPages().length;
    expect(pages).toBe(PRODUCT.formCount + 8);
    expect(pages % 2).toBe(0);
    expect(pages).toBeGreaterThanOrEqual(24);
    expect(pages).toBeLessThanOrEqual(108);
    expect(MARGINS.gutter).toBeGreaterThanOrEqual(minGutterIn(pages));
    expect(MARGINS.outside).toBeGreaterThanOrEqual(0.25);
  });

  it("puts the gutter on the binding side", () => {
    const styles = [
      ...interiorHtml().matchAll(/class="page" style="padding:([^"]+)"/g),
    ];
    expect(styles[0]?.[1]).toBe("0.35in 0.35in 0.35in 0.5in");
    expect(styles[1]?.[1]).toBe("0.35in 0.5in 0.35in 0.35in");
  });

  it("builds a cover", () => {
    expect(coverHtml()).toContain("396.11");
  });
});

describe("fillable PDF", () => {
  const pdf = Buffer.from(fillablePdf()).toString("latin1");

  it("has a cross-reference table that points at its objects", () => {
    const start = Number(/startxref\n(\d+)/.exec(pdf)?.[1]);
    expect(pdf.slice(start, start + 4)).toBe("xref");
    const offsets = [...pdf.matchAll(/(\d{10}) 00000 n /g)].map((m) => Number(m[1]));
    offsets.forEach((offset, i) => {
      expect(pdf.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true);
    });
  });

  it("has uniquely named fields", () => {
    const names = [...pdf.matchAll(/\/T \((\w+)\)/g)].map((m) => m[1]);
    expect(names).toHaveLength(40);
    expect(new Set(names).size).toBe(names.length);
  });

  it("wraps without losing words", () => {
    expect(wrap("aa bb cc", 5)).toEqual(["aa bb", "cc"]);
  });
});

describe("interactive app", () => {
  it("loads nothing from outside itself", () => {
    const html = appHtml();
    expect(html).not.toMatch(/<(script|link|img)[^>]+(src|href)=/);
    expect(html).toContain("default-src 'none'");
    expect(html).not.toContain("innerHTML");
  });

  it("has a script that parses", () => {
    const script = /<script>([\s\S]*)<\/script>/.exec(appHtml())?.[1] ?? "";
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    expect(() => new Function(script)).not.toThrow();
  });
});

describe("cover size correction", () => {
  it("rewrites the MediaBox without changing the file length", () => {
    const before = Buffer.from("<< /MediaBox [0 0 899.04 666] >>");
    const after = setMediaBox(before, { width: 898.2144, height: 666 });
    expect(after.length).toBe(before.length);
    expect(Buffer.from(after).toString()).toContain("[0 0 898.21 666]");
  });
});
