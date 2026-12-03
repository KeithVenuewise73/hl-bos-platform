// media-review — the private photo review (migration 0055).
//
// Takes photos from the photographer's DateSort ("Send for review") and lets
// the OWNER review them: approve, reject, rename a folder, move photos, start a
// new folder, create a team. All the decisions are in
// ../_shared/review/core.ts and tested offline; this file only connects them to
// the database, Storage and Supabase Auth.
//
// The `review` schema is not API-exposed, so this function talks to it directly
// over SUPABASE_DB_URL. DateSort connects once with the fingerprint of its own
// key (the connect window migration 0055 opens). The owner signs in with
// Supabase Auth; who counts as the owner is the REVIEW_OWNER_EMAILS setting
// (comma-separated), kept in the function's secrets, never in the repository.
// REVIEW_VOTE_SALT (also a secret) keeps the anonymous page-interest count honest.
// Without it every owner route answers 503. It answers 503 until 0055 is applied.
//
// verify_jwt = false (supabase/config.toml): the function does its own checks
// (publisher key, or a verified and confirmed owner sign-in).
//
// NOT DEPLOYED until the CEO approves it through the protected Deploy workflow.

import postgres from "npm:postgres@3.4.5";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { handle, userFromAuth, type ReviewFiles } from "../_shared/review/core.ts";
import { pgStore, publisherFingerprint } from "../_shared/review/pg-store.ts";
import { makeSocialPublisher } from "../_shared/review/social.ts";
import { pgShopStore } from "../_shared/review/shop-pg.ts";
import {
  printfulPartner,
  stripePayments,
  type ShopDeps,
} from "../_shared/review/shop.ts";

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve: (h: (req: Request) => Promise<Response>) => void;
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const OWNERS = (Deno.env.get("REVIEW_OWNER_EMAILS") ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter((e) => e.includes("@"));

// A secret only this function holds, for the anonymous "I'd like this" fingerprints.
const VOTER_SALT = Deno.env.get("REVIEW_VOTE_SALT") ?? "";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL") ?? "", { prepare: false, max: 3 });
const storage = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
}).storage;
const store = pgStore(sql);

// Posts to Instagram / Facebook with the login token named on each account (a secret).
// Nothing can be posted until an account row and its secret exist.
const social = makeSocialPublisher({ secret: (name) => Deno.env.get(name) });

// The shop (migration 0061). The payment and print services are connected only when their
// keys are set as secrets on this function; until then the shop says it is not open and no
// order can be started. No key is ever read from a table or written in the repository.
const STRIPE_KEY = Deno.env.get("SHOP_STRIPE_SECRET_KEY") ?? "";
const STRIPE_HOOK = Deno.env.get("SHOP_STRIPE_WEBHOOK_SECRET") ?? "";
const PRINTFUL = Deno.env.get("SHOP_PRINTFUL_TOKEN") ?? "";
const shop: ShopDeps = {
  store: pgShopStore(sql),
  payments:
    STRIPE_KEY && STRIPE_HOOK
      ? stripePayments({ secretKey: STRIPE_KEY, webhookSecret: STRIPE_HOOK })
      : null,
  print: PRINTFUL ? printfulPartner({ token: PRINTFUL }) : null,
  returnUrl:
    Deno.env.get("SHOP_RETURN_URL") ?? "https://5starsportsmedia.com/shop.html",
};

const files: ReviewFiles = {
  async signedUrls(paths, seconds) {
    const out = new Map<string, string>();
    if (paths.length === 0) return out;
    const { data, error } = await storage
      .from("review-photos")
      .createSignedUrls(paths, seconds);
    if (error) throw error;
    for (const d of data ?? []) if (d.path && d.signedUrl) out.set(d.path, d.signedUrl);
    return out;
  },
  async signedUploadUrl(path) {
    const { data, error } = await storage
      .from("review-photos")
      .createSignedUploadUrl(path, { upsert: true });
    if (error || !data) throw error ?? new Error("no upload url");
    return data.signedUrl;
  },
  async copyToPublic(path) {
    const { error } = await storage
      .from("review-photos")
      .copy(path, path, { destinationBucket: "review-public" });
    // A file already copied by an earlier try is fine.
    if (error && !/already exists|duplicate/i.test(error.message)) throw error;
  },
  async removePublic(paths) {
    if (paths.length === 0) return;
    const { error } = await storage.from("review-public").remove(paths);
    if (error) throw error;
  },
  async removePrivate(paths) {
    if (paths.length === 0) return;
    const { error } = await storage.from("review-photos").remove(paths);
    if (error) throw error;
  },
  async signedDownload(path, filename, seconds) {
    const { data, error } = await storage
      .from("review-photos")
      .createSignedUrl(path, seconds, { download: filename });
    if (error || !data) throw error ?? new Error("no download link");
    return data.signedUrl;
  },
  publicUrl(path) {
    return storage.from("review-public").getPublicUrl(path).data.publicUrl;
  },
};

/** Ask Supabase Auth who this access token belongs to. */
async function verifyUser(token: string) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: ANON_KEY || SERVICE_KEY, authorization: `Bearer ${token}` },
  }).catch(() => null);
  if (res === null || !res.ok) return null;
  return userFromAuth(await res.json().catch(() => null));
}

Deno.serve(async (req: Request): Promise<Response> => {
  try {
    const publisherKeySha256 = await publisherFingerprint(sql).catch(() => {
      throw new Error("not-applied");
    });
    return await handle(req, {
      store,
      files,
      publisherKeySha256,
      ownerEmails: OWNERS,
      verifyUser,
      voterSalt: VOTER_SALT,
      social,
      shop,
    });
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    if (m === "not-applied") {
      return new Response(
        JSON.stringify({ error: "The review area is not switched on yet." }),
        {
          status: 503,
          headers: { "content-type": "application/json" },
        },
      );
    }
    console.error("[media-review]", m);
    return new Response(
      JSON.stringify({ error: "Something went wrong. Try again in a minute." }),
      {
        status: 500,
        headers: { "content-type": "application/json" },
      },
    );
  }
});
