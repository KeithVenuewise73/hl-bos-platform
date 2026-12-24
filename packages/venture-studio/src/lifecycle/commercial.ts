/**
 * Commercial and consumer software records: validation and de-duplication.
 *
 * A record is only as good as its sources. Anything without a source URL is rejected, a price without a source URL
 * loses its amount, and merging two sightings of one product keeps BOTH sets of evidence.
 */
export interface PricePoint {
  plan: string;
  /** Null means the price is quote-based or was not published. Never zero for unknown. */
  amountUsd: number | null;
  unit: string;
  asStated: string;
  sourceUrl: string;
}

export interface ReviewPoint {
  site: string;
  rating: number | null;
  outOf: number | null;
  count: number | null;
  sourceUrl: string;
}

export interface SourceRef {
  url: string;
  title: string;
  kind: string;
}

export interface CommercialProduct {
  id: string;
  name: string;
  vendor: string;
  website: string | null;
  category: string;
  subcategory?: string;
  industries: string[];
  targetCustomers: string[];
  description: string;
  primaryFunctionality: string;
  features: string[];
  pricing: PricePoint[];
  setupFeeUsd: number | null;
  subscriptionModel: string | null;
  reviews: ReviewPoint[];
  strengths: string[];
  weaknesses: string[];
  integrations: string[];
  aiCapabilities: string[];
  deployment: string | null;
  licensing: string | null;
  sources: SourceRef[];
  confidence: "low" | "medium" | "high";
  researchedOn: string;
  adModel?: string | null;
  downloadIndicator?: { asStated: string; sourceUrl: string } | null;
  customerComplaints?: string[];
  requestedFeatures?: string[];
  appStore?: { apple: string | null; google: string | null };
}

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const strs = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(str).filter(Boolean) : [];
const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
const url = (v: unknown): string | null =>
  /^https?:\/\/[^\s]+$/.test(str(v)) ? str(v) : null;
const obj = (v: unknown): Record<string, unknown> =>
  v !== null && typeof v === "object" ? (v as Record<string, unknown>) : {};
const list = (v: unknown) => (Array.isArray(v) ? v.map(obj) : []);

export const slug = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const domainOf = (u: string | null): string | null => {
  if (!u) return null;
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

export interface ParseResult {
  products: CommercialProduct[];
  rejected: { index: number; reason: string }[];
}

export function parseProducts(raw: unknown, researchedOn: string): ParseResult {
  const out: ParseResult = { products: [], rejected: [] };
  if (!Array.isArray(raw)) {
    out.rejected.push({ index: -1, reason: "The file is not a list of records." });
    return out;
  }
  raw.forEach((item, index) => {
    const r = obj(item);
    const name = str(r["name"]);
    const category = str(r["category"]);
    const sources = list(r["sources"]).flatMap((s) => {
      const u = url(s["url"]);
      return u
        ? [{ url: u, title: str(s["title"]), kind: str(s["kind"]) || "other" }]
        : [];
    });
    if (!name || !category) {
      out.rejected.push({ index, reason: "No name or category." });
      return;
    }
    if (!sources.length) {
      out.rejected.push({ index, reason: `${name}: no source URL.` });
      return;
    }
    const pricing: PricePoint[] = list(r["pricing"]).map((p) => {
      const sourceUrl = url(p["sourceUrl"]) ?? "";
      return {
        plan: str(p["plan"]),
        amountUsd: sourceUrl ? num(p["amountUsd"]) : null,
        unit: str(p["unit"]) || "quote",
        asStated: str(p["asStated"]),
        sourceUrl,
      };
    });
    const reviews: ReviewPoint[] = list(r["reviews"]).flatMap((v) => {
      const sourceUrl = url(v["sourceUrl"]);
      return sourceUrl
        ? [
            {
              site: str(v["site"]),
              rating: num(v["rating"]),
              outOf: num(v["outOf"]),
              count: num(v["count"]),
              sourceUrl,
            },
          ]
        : [];
    });
    const confidence = str(r["confidence"]);
    const dl = obj(r["downloadIndicator"]);
    const app = obj(r["appStore"]);
    const website = url(r["website"]);
    out.products.push({
      id: slug(`${category}-${name}`),
      name,
      vendor: str(r["vendor"]) || name,
      website,
      category,
      ...(str(r["subcategory"]) ? { subcategory: str(r["subcategory"]) } : {}),
      industries: strs(r["industries"]),
      targetCustomers: strs(r["targetCustomers"]),
      description: str(r["description"]),
      primaryFunctionality: str(r["primaryFunctionality"]),
      features: [...new Set(strs(r["features"]))],
      pricing,
      setupFeeUsd: num(r["setupFeeUsd"]),
      subscriptionModel: str(r["subscriptionModel"]) || null,
      reviews,
      strengths: strs(r["strengths"]),
      weaknesses: strs(r["weaknesses"]),
      integrations: strs(r["integrations"]),
      aiCapabilities: strs(r["aiCapabilities"]),
      deployment: str(r["deployment"]) || null,
      licensing: str(r["licensing"]) || null,
      sources,
      confidence: confidence === "high" || confidence === "medium" ? confidence : "low",
      researchedOn: str(r["researchedOn"]) || researchedOn,
      adModel: str(r["adModel"]) || null,
      downloadIndicator:
        str(dl["asStated"]) && url(dl["sourceUrl"])
          ? { asStated: str(dl["asStated"]), sourceUrl: str(dl["sourceUrl"]) }
          : null,
      customerComplaints: strs(r["customerComplaints"]),
      requestedFeatures: strs(r["requestedFeatures"]),
      appStore: { apple: url(app["apple"]), google: url(app["google"]) },
    });
  });
  return out;
}

const dedupeKey = (p: CommercialProduct): string => `${p.category}|${slug(p.name)}`;

const uniqBy = <T>(items: T[], key: (t: T) => string): T[] => [
  ...new Map(items.map((i) => [key(i), i])).values(),
];

/** Merge `incoming` into `existing`. Newer facts win; no evidence is discarded. */
export function mergeProducts(
  existing: CommercialProduct[],
  incoming: CommercialProduct[],
): { products: CommercialProduct[]; added: number; updated: number } {
  const map = new Map(existing.map((p) => [dedupeKey(p), p]));
  let added = 0;
  let updated = 0;
  for (const p of incoming) {
    const k = dedupeKey(p);
    const old = map.get(k);
    if (!old) {
      map.set(k, p);
      added++;
      continue;
    }
    const [a, b] = p.researchedOn >= old.researchedOn ? [old, p] : [p, old];
    const merged: CommercialProduct = {
      ...a,
      ...b,
      id: old.id,
      website: b.website ?? a.website,
      features: [...new Set([...a.features, ...b.features])],
      industries: [...new Set([...a.industries, ...b.industries])],
      integrations: [...new Set([...a.integrations, ...b.integrations])],
      pricing: b.pricing.length ? b.pricing : a.pricing,
      reviews: uniqBy([...a.reviews, ...b.reviews], (r) => r.sourceUrl + r.site),
      sources: uniqBy([...a.sources, ...b.sources], (s) => s.url),
    };
    if (JSON.stringify(merged) !== JSON.stringify(old)) updated++;
    map.set(k, merged);
  }
  return { products: [...map.values()], added, updated };
}

/** Records older than `maxAgeDays` need their sources checked again. */
export function staleProducts(
  products: CommercialProduct[],
  asOf: Date,
  maxAgeDays = 90,
): CommercialProduct[] {
  return products.filter(
    (p) => (asOf.getTime() - Date.parse(p.researchedOn)) / 86_400_000 > maxAgeDays,
  );
}
