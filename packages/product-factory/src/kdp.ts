/**
 * KDP paperback arithmetic: Amazon.com, black ink, regular trim.
 * Rates checked 2026-12-24 by search only (kdp.amazon.com could not be fetched).
 * Confirm in KDP's royalty calculator before setting a price.
 */

export const TRIM = { widthIn: 6, heightIn: 9 } as const;
export const BLEED_IN = 0.125;
const WHITE_PAPER_IN_PER_PAGE = 0.002252;

export function printCostUsd(pages: number): number {
  if (!Number.isInteger(pages) || pages < 24 || pages > 828) {
    throw new RangeError(`unsupported page count: ${pages}`);
  }
  // Flat rate up to 110 pages; fixed plus per-page above that.
  return pages <= 110 ? 2.3 : round2(1 + pages * 0.012);
}

export function royaltyUsd(listPriceUsd: number, pages: number): number {
  const rate = listPriceUsd >= 9.99 ? 0.6 : 0.5;
  return round2(listPriceUsd * rate - printCostUsd(pages));
}

export function minGutterIn(pages: number): number {
  if (pages <= 150) return 0.375;
  if (pages <= 300) return 0.5;
  if (pages <= 500) return 0.625;
  if (pages <= 700) return 0.75;
  return 0.875;
}

export function spineWidthIn(pages: number): number {
  return pages * WHITE_PAPER_IN_PER_PAGE;
}

export function coverSizeIn(pages: number): { width: number; height: number } {
  return {
    width: 2 * BLEED_IN + 2 * TRIM.widthIn + spineWidthIn(pages),
    height: 2 * BLEED_IN + TRIM.heightIn,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
