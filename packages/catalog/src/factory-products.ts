/**
 * Factory-registered products.
 *
 * `factory-products.json` is written by the Factory release step (a JSON array of
 * `Asset`). It is merged into the one Enterprise Catalog here, so a released
 * product appears everywhere the catalog is read. There is no second inventory.
 *
 * The file is machine-written, so it is checked rather than trusted: a malformed
 * entry, a non-product, or an id the catalog already uses is left out and named
 * in `rejected`. The test suite fails when the checked-in file rejects anything.
 */

import type { Asset } from "./types";

export interface FactoryMerge {
  assets: Asset[];
  rejected: string[];
}

function isProductAsset(v: unknown): v is Asset {
  if (typeof v !== "object" || v === null) return false;
  const a = v as Record<string, unknown>;
  return (
    a["kind"] === "product" &&
    ["id", "name", "summary", "maturity", "owner", "layer"].every(
      (k) => typeof a[k] === "string" && a[k] !== "",
    ) &&
    Array.isArray(a["reuse"]) &&
    a["reuse"].length > 0 &&
    Array.isArray(a["relationships"])
  );
}

export function mergeFactoryProducts(
  raw: unknown,
  takenIds: ReadonlySet<string>,
): FactoryMerge {
  if (!Array.isArray(raw)) {
    return { assets: [], rejected: ["factory-products.json is not an array"] };
  }
  const assets: Asset[] = [];
  const rejected: string[] = [];
  const taken = new Set(takenIds);
  raw.forEach((entry: unknown, i) => {
    if (!isProductAsset(entry)) {
      rejected.push(`entry ${i}: not a well-formed product asset`);
    } else if (taken.has(entry.id)) {
      rejected.push(`entry ${i}: id ${entry.id} is already in the catalog`);
    } else {
      taken.add(entry.id);
      assets.push(entry);
    }
  });
  return { assets, rejected };
}
