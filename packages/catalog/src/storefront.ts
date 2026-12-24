/**
 * The storefront's sales listings.
 *
 * A listing is how ONE catalog asset is offered for sale. It is keyed by the
 * asset id and carries no identity of its own: the name comes from the catalog,
 * and a listing whose asset does not exist is dropped. There is no product
 * database besides the Enterprise Catalog.
 *
 * A product is purchasable only when every one of its release gates is met.
 */

import { CATALOG, FACTORY_ASSET_IDS } from "./registry";
import type { Asset, Catalog } from "./types";

export type Audience = "business" | "consumer";

export interface Plan {
  id: string;
  name: string;
  monthlyPriceCents: number;
  /** Most memberships that may ever be issued on this plan. Null: no limit. */
  memberLimit: number | null;
}

export interface Feature {
  text: string;
  /** The source file in the product's repository where this was found. */
  source: string;
}

export interface Screenshot {
  /** Path served by the storefront app. */
  src: string;
  alt: string;
  caption: string;
}

export interface Link {
  label: string;
  url: string;
}

export interface ReleaseGate {
  id: string;
  /** What must be true. */
  label: string;
  met: boolean;
  /** Why it is, or is not, met. Internal: never shown to the public. */
  evidence: string;
}

export interface SalesListing {
  assetId: string;
  slug: string;
  category: string;
  audience: Audience;
  description: string;
  features: Feature[];
  screenshots: Screenshot[];
  plans: Plan[];
  trialDays: number;
  demoUrl: string | null;
  appLinks: Link[];
  installUrl: string | null;
  /** Catalog asset ids worth offering alongside this one. */
  relatedIds: string[];
  releaseGates: ReleaseGate[];
  /** Internal: contradictions found in the product's own copy. */
  discrepancies: string[];
}

export interface StoreProduct extends SalesListing {
  name: string;
}

const HOMEHUDDLE: SalesListing = {
  assetId: "prod.homehuddle",
  slug: "homehuddle",
  category: "Sports and Family",
  audience: "consumer",
  description:
    "One calendar for a busy sports family: team events and family events together, with overlapping times flagged.",
  features: [
    {
      text: "Team schedule events and family events in one calendar",
      source: "homehuddle/calendar.html",
    },
    {
      text: "Flags events whose times overlap",
      source: "homehuddle/calendar.html (detectConflicts)",
    },
    {
      text: "Add your own family events and assign them to a family member",
      source: "homehuddle/calendar.html (Add event)",
    },
    {
      text: "Open an event's location in a maps app",
      source: "homehuddle/calendar.html (openMaps)",
    },
    {
      text: "Invite family members to the family account",
      source: "homehuddle/account.html (invite_family_member)",
    },
    {
      text: "Create an athlete profile for a child",
      source: "homehuddle/create-athlete.html",
    },
  ],
  screenshots: [
    {
      src: "/store/homehuddle/demo-calendar.png",
      alt: "HomeHuddle demo calendar showing sample family sports events",
      caption: "HomeHuddle's demo page. Sample data, not a real family.",
    },
  ],
  plans: [
    { id: "founder", name: "Founder", monthlyPriceCents: 499, memberLimit: 100 },
    { id: "standard", name: "Standard", monthlyPriceCents: 999, memberLimit: null },
  ],
  trialDays: 14,
  demoUrl: "https://venuewise.net/homehuddle/demo.html",
  appLinks: [{ label: "Sign in", url: "https://venuewise.net/homehuddle/login.html" }],
  installUrl: "https://venuewise.net/homehuddle/calendar.html",
  relatedIds: ["app.hype-video", "app.highlightai-football"],
  releaseGates: [
    {
      id: "billing-source-verified",
      label: "The billing checkout function's source is in a repository and verified",
      met: false,
      evidence:
        "The source is in homehuddle pull request 4, which is not merged. No signed-in payment has been verified.",
    },
    {
      id: "one-price",
      label: "Every page states the same price",
      met: false,
      evidence: "Corrected in homehuddle pull request 4, which is not merged.",
    },
    {
      id: "legacy-login-retired",
      label: "The legacy PIN login is retired",
      met: false,
      evidence:
        "The old sign-in page (root login.html) is still published and does not work.",
    },
    {
      id: "admin-access-secured",
      label: "Admin pages are protected by real sign-in",
      met: false,
      evidence:
        "Server-side admin sign-in was merged in homehuddle pull request 5. A real admin sign-in has not been confirmed here.",
    },
    {
      id: "founder-cap-enforced",
      label: "The live billing enforces the founder limit",
      met: false,
      evidence:
        "The deployed checkout reserves against a limit of 100 in the database. Not yet exercised with a real payment.",
    },
    {
      id: "live-payment-provider",
      label: "The storefront has a real payment provider",
      met: false,
      evidence: "Only a test payment provider exists.",
    },
  ],
  discrepancies: [
    "Founder limit: the business decision is 100 memberships; live copy says 'first 150 families'.",
    "Founder price: join and calendar pages say $4.99; landing, athlete and terms pages say $4.95.",
    "Trial length: join and calendar pages say 14 days; terms.html says 30 days.",
  ],
};

export const SALES_LISTINGS: readonly SalesListing[] = [HOMEHUDDLE];

/** A Factory product with no written listing yet: visible, and not for sale. */
function factoryListing(asset: Asset): SalesListing {
  return {
    assetId: asset.id,
    slug: asset.id.replace(/^product\./, "").replace(/[^a-z0-9]+/gi, "-"),
    category: "New from the Factory",
    audience: "business",
    description: asset.summary,
    features: [],
    screenshots: [],
    plans: [],
    trialDays: 0,
    demoUrl: null,
    appLinks: [],
    installUrl: null,
    relatedIds: [],
    releaseGates: [
      {
        id: "sales-listing-approved",
        label: "A sales listing has been written and approved",
        met: false,
        evidence: "Registered by the Factory; no listing exists.",
      },
    ],
    discrepancies: [],
  };
}

export function buildStorefront(
  catalog: Catalog = CATALOG,
  listings: readonly SalesListing[] = SALES_LISTINGS,
  factoryIds: ReadonlySet<string> = FACTORY_ASSET_IDS,
): StoreProduct[] {
  const assets = new Map(catalog.assets.map((a) => [a.id, a]));
  const listed = new Set(listings.map((l) => l.assetId));
  const derived = [...factoryIds]
    .filter((id) => !listed.has(id))
    .flatMap((id) => {
      const a = assets.get(id);
      return a ? [factoryListing(a)] : [];
    });
  return [...listings, ...derived].flatMap((l) => {
    const a = assets.get(l.assetId);
    return a ? [{ ...l, name: a.name }] : [];
  });
}

/** True only when there are gates, every one is met, and there is a plan. */
export function isPurchasable(listing: SalesListing): boolean {
  return (
    listing.plans.length > 0 &&
    listing.releaseGates.length > 0 &&
    listing.releaseGates.every((g) => g.met)
  );
}

export function searchStore(
  products: readonly StoreProduct[],
  query = "",
  category = "",
): StoreProduct[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return products.filter((p) => {
    if (category && p.category !== category) return false;
    const body = [p.name, p.description, p.category, ...p.features.map((f) => f.text)]
      .join(" ")
      .toLowerCase();
    return terms.every((t) => body.includes(t));
  });
}

export function formatMonthly(cents: number): string {
  return `$${(cents / 100).toFixed(2)}/month`;
}
