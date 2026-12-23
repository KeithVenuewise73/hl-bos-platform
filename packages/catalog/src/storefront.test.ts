import { describe, it, expect } from "vitest";
import { CATALOG, FACTORY_REJECTED } from "./registry";
import { mergeFactoryProducts } from "./factory-products";
import {
  SALES_LISTINGS,
  buildStorefront,
  isPurchasable,
  searchStore,
  type SalesListing,
} from "./storefront";
import type { Asset } from "./types";

const ids = new Set(CATALOG.assets.map((a) => a.id));
const homehuddle = () => buildStorefront().find((p) => p.slug === "homehuddle")!;

const factoryAsset: Asset = {
  id: "product.sample_tool",
  kind: "product",
  name: "Sample Tool",
  summary: "A sample.",
  maturity: "built_undeployed",
  reuse: ["commercial"],
  owner: "Herman Legacy Digital",
  layer: "HLVS",
  relationships: [],
};

describe("sales listings", () => {
  it("are keyed to real catalog assets, with unique ids and slugs", () => {
    for (const l of SALES_LISTINGS) {
      expect(ids.has(l.assetId), l.assetId).toBe(true);
      for (const r of l.relatedIds) expect(ids.has(r), r).toBe(true);
    }
    const slugs = SALES_LISTINGS.map((l) => l.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).not.toContain("account");
  });

  it("take their name from the catalog and are dropped without an asset", () => {
    expect(homehuddle().name).toBe("HomeHuddle");
    expect(buildStorefront({ assets: [] })).toEqual([]);
  });

  it("price HomeHuddle as Founder $4.99 (100) and Standard $9.99", () => {
    expect(
      homehuddle().plans.map((p) => [p.id, p.monthlyPriceCents, p.memberLimit]),
    ).toEqual([
      ["founder", 499, 100],
      ["standard", 999, null],
    ]);
    expect(homehuddle().discrepancies.join(" ")).toContain("150 families");
  });

  it("cite a source for every feature", () => {
    for (const f of homehuddle().features) expect(f.source).toContain("homehuddle/");
  });
});

describe("release gates", () => {
  it("leave HomeHuddle not purchasable today: every gate is unmet", () => {
    expect(homehuddle().releaseGates.every((g) => !g.met)).toBe(true);
    expect(isPurchasable(homehuddle())).toBe(false);
  });

  it("require every gate, and at least one gate and one plan", () => {
    const gate = (met: boolean) => ({ id: "g", label: "g", met, evidence: "e" });
    const base: SalesListing = homehuddle();
    expect(isPurchasable({ ...base, releaseGates: [gate(true), gate(true)] })).toBe(
      true,
    );
    expect(isPurchasable({ ...base, releaseGates: [gate(true), gate(false)] })).toBe(
      false,
    );
    expect(isPurchasable({ ...base, releaseGates: [] })).toBe(false);
    expect(isPurchasable({ ...base, releaseGates: [gate(true)], plans: [] })).toBe(
      false,
    );
  });
});

describe("search", () => {
  it("matches words and category", () => {
    const all = buildStorefront();
    expect(searchStore(all, "calendar overlap").map((p) => p.slug)).toContain(
      "homehuddle",
    );
    expect(searchStore(all, "", "Sports and Family").length).toBeGreaterThan(0);
    expect(searchStore(all, "forklift")).toEqual([]);
    expect(searchStore(all, "", "No such category")).toEqual([]);
  });
});

describe("Factory-registered products", () => {
  it("the checked-in file rejects nothing", () => {
    expect(FACTORY_REJECTED).toEqual([]);
  });

  it("are merged, and bad or duplicate entries are named and left out", () => {
    const merged = mergeFactoryProducts(
      [factoryAsset, factoryAsset, { id: "x" }],
      new Set(),
    );
    expect(merged.assets).toEqual([factoryAsset]);
    expect(merged.rejected).toHaveLength(2);
    expect(mergeFactoryProducts({}, new Set()).rejected).toHaveLength(1);
  });

  it("appear in the store, not for sale", () => {
    const store = buildStorefront(
      { assets: [...CATALOG.assets, factoryAsset] },
      SALES_LISTINGS,
      new Set([factoryAsset.id]),
    );
    const p = store.find((x) => x.assetId === factoryAsset.id)!;
    expect(p.name).toBe("Sample Tool");
    expect(isPurchasable(p)).toBe(false);
  });
});
