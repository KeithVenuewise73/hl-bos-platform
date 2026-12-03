// The photo shop — paid downloads and printed novelty items (migration 0061).
//
// Everything here is decided in code that can be tested offline: what a visitor is
// offered, how an order is started, how a payment is trusted, and how a printed item is
// handed to the print service. The two outside services sit behind small interfaces
// (`ShopPayments`, `PrintPartner`), so tests use stand-ins and nothing here can charge a
// card or order a mug until a real account's keys are connected in the function's secrets.
//
// Rules this file keeps:
//   * A price is never taken from the visitor's page. It comes from the products table.
//   * A payment is trusted only when the payment service's signature checks out, and
//     only for the exact amount the order was started for (the database enforces that).
//   * A download link is given only for a PAID order, and it is short-lived.
//   * If the payment service or the print service is not connected, the shop says so
//     plainly. It never pretends to take an order.
import { Buffer } from "node:buffer";
import { createHmac, timingSafeEqual } from "node:crypto";

export interface ProductRow {
  key: string;
  title: string;
  kind: "digital" | "printed";
  price_cents: number;
  partner_sku: string | null;
  active: boolean;
}

export interface ShopOffer {
  key: string;
  title: string;
  kind: "digital" | "printed";
  price_cents: number;
  currency: string;
}

export interface StartedOrder {
  order_id: string;
  total_cents: number;
  currency: string;
  title: string;
  kind: "digital" | "printed";
}

export interface PrintJob {
  order_id: string;
  line_id: string;
  photo_id: string;
  web_path: string;
  large_path: string | null;
  partner_sku: string;
  qty: number;
  ship_to: ShipTo | null;
}

export interface ShipTo {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface ShopStore {
  settings(): Promise<{
    enabled: boolean;
    currency: string;
    for_sale: number;
    public_photos: number;
  }>;
  setEnabled(enabled: boolean): Promise<void>;
  setForSale(ids: string[], on: boolean): Promise<number>;
  setProduct(
    key: string,
    priceCents: number | null,
    active: boolean | null,
    partnerSku: string | null,
  ): Promise<void>;
  products(): Promise<ProductRow[]>;
  offer(photo: string): Promise<ShopOffer[]>;
  startOrder(photo: string, product: string, qty: number): Promise<StartedOrder | null>;
  orderSession(order: string, session: string): Promise<void>;
  orderPaid(
    session: string,
    amountCents: number,
    email: string | null,
    shipTo: ShipTo | null,
  ): Promise<{ order_id: string; newly_paid: boolean } | null>;
  ordersToPrint(): Promise<PrintJob[]>;
  linePrinted(line: string, partnerRef: string): Promise<void>;
  orderDownload(session: string): Promise<{ path: string; filename: string } | null>;
}

// --- the outside services -------------------------------------------------------

export interface PaidEvent {
  sessionId: string;
  amountCents: number;
  email: string | null;
  shipTo: ShipTo | null;
}

export interface ShopPayments {
  createCheckout(o: {
    orderId: string;
    title: string;
    qty: number;
    unitCents: number;
    currency: string;
    wantsShipping: boolean;
    successUrl: string;
    cancelUrl: string;
  }): Promise<{ sessionId: string; url: string }>;
  /** Throws when the signature is wrong. Returns null for events that are not a completed payment. */
  verifyWebhook(raw: string, signature: string | null, nowMs: number): PaidEvent | null;
}

export interface PrintPartner {
  /** One order for all of an order's printed lines. Returns the partner's own order number. */
  createOrder(o: {
    reference: string;
    shipTo: ShipTo;
    lines: { sku: string; qty: number; fileUrl: string }[];
  }): Promise<{ ref: string }>;
}

export interface ShopDeps {
  store: ShopStore;
  /** null until a payment account is connected. */
  payments: ShopPayments | null;
  /** null until a print service is connected. */
  print: PrintPartner | null;
  /** The public page buyers return to, e.g. https://5starsportsmedia.com/shop.html */
  returnUrl: string;
}

export const DOWNLOAD_LINK_SECONDS = 10 * 60;
export const PRINT_FILE_SECONDS = 24 * 60 * 60;

// --- Stripe Checkout ---------------------------------------------------------------

export function stripePayments(opts: {
  secretKey: string;
  webhookSecret: string;
  fetcher?: typeof fetch;
}): ShopPayments {
  const f = opts.fetcher ?? fetch;
  return {
    async createCheckout(o) {
      const form = new URLSearchParams();
      form.set("mode", "payment");
      form.set("success_url", o.successUrl);
      form.set("cancel_url", o.cancelUrl);
      form.set("client_reference_id", o.orderId);
      form.set("line_items[0][quantity]", String(o.qty));
      form.set("line_items[0][price_data][currency]", o.currency);
      form.set("line_items[0][price_data][unit_amount]", String(o.unitCents));
      form.set("line_items[0][price_data][product_data][name]", o.title);
      if (o.wantsShipping)
        form.set("shipping_address_collection[allowed_countries][0]", "US");
      const res = await f("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          authorization: `Bearer ${opts.secretKey}`,
          "content-type": "application/x-www-form-urlencoded",
          // The same order never creates two checkouts if this is retried.
          "idempotency-key": `order-${o.orderId}`,
        },
        body: form,
      });
      const j = (await res.json().catch(() => null)) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      } | null;
      if (!res.ok || !j?.id || !j.url)
        throw new Error(`payment service refused: ${j?.error?.message ?? res.status}`);
      return { sessionId: j.id, url: j.url };
    },
    verifyWebhook(raw, signature, nowMs) {
      return verifyStripeEvent(raw, signature, opts.webhookSecret, nowMs);
    },
  };
}

/** Stripe's signed-webhook scheme: header `t=<unix>,v1=<hmac of "t.body">`, five minutes' grace. */
export function verifyStripeEvent(
  raw: string,
  header: string | null,
  secret: string,
  nowMs: number,
): PaidEvent | null {
  if (!secret) throw new Error("no signing secret");
  if (!header) throw new Error("missing signature");
  const parts = new Map<string, string[]>();
  for (const kv of header.split(",")) {
    const i = kv.indexOf("=");
    if (i < 0) continue;
    const k = kv.slice(0, i).trim();
    parts.set(k, [...(parts.get(k) ?? []), kv.slice(i + 1).trim()]);
  }
  const t = Number(parts.get("t")?.[0]);
  if (!Number.isFinite(t)) throw new Error("bad signature timestamp");
  if (Math.abs(nowMs / 1000 - t) > 300) throw new Error("signature too old");
  const want = createHmac("sha256", secret).update(`${t}.${raw}`).digest();
  const ok = (parts.get("v1") ?? []).some((hex) => {
    const got = Buffer.from(hex, "hex");
    return got.length === want.length && timingSafeEqual(got, want);
  });
  if (!ok) throw new Error("signature does not match");

  let e: {
    type?: string;
    data?: {
      object?: {
        id?: string;
        payment_status?: string;
        amount_total?: number;
        customer_details?: {
          email?: string;
          name?: string;
          address?: Record<string, string>;
        };
        shipping_details?: { name?: string; address?: Record<string, string> };
        collected_information?: {
          shipping_details?: { name?: string; address?: Record<string, string> };
        };
      };
    };
  };
  try {
    e = JSON.parse(raw);
  } catch {
    throw new Error("not JSON");
  }
  const o = e.data?.object;
  if (e.type !== "checkout.session.completed" || !o?.id || o.payment_status !== "paid")
    return null;
  if (typeof o.amount_total !== "number") return null;
  const ship = o.collected_information?.shipping_details ?? o.shipping_details;
  const a = ship?.address;
  return {
    sessionId: o.id,
    amountCents: o.amount_total,
    email: o.customer_details?.email ?? null,
    shipTo:
      ship && a
        ? {
            name: ship.name ?? o.customer_details?.name ?? "",
            line1: a["line1"] ?? "",
            line2: a["line2"] || undefined,
            city: a["city"] ?? "",
            state: a["state"] ?? "",
            postal_code: a["postal_code"] ?? "",
            country: a["country"] ?? "US",
          }
        : null,
  };
}

// --- Printful (written to the service's published order format; NOT yet run against a real
// account — see the note in the shop's owner screen) ------------------------------------------

export function printfulPartner(opts: {
  token: string;
  fetcher?: typeof fetch;
}): PrintPartner {
  const f = opts.fetcher ?? fetch;
  return {
    async createOrder(o) {
      const items = o.lines.map((l) => {
        const variant = Number(l.sku);
        if (!Number.isInteger(variant) || variant <= 0)
          throw new Error(`the print code "${l.sku}" is not a number`);
        return { variant_id: variant, quantity: l.qty, files: [{ url: l.fileUrl }] };
      });
      // confirm=false: the order is created as a DRAFT. Nothing is printed or billed by the
      // print service until the owner confirms it there.
      const res = await f("https://api.printful.com/orders?confirm=false", {
        method: "POST",
        headers: {
          authorization: `Bearer ${opts.token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          external_id: o.reference,
          recipient: {
            name: o.shipTo.name,
            address1: o.shipTo.line1,
            address2: o.shipTo.line2,
            city: o.shipTo.city,
            state_code: o.shipTo.state,
            country_code: o.shipTo.country,
            zip: o.shipTo.postal_code,
          },
          items,
        }),
      });
      const j = (await res.json().catch(() => null)) as {
        result?: { id?: number | string };
        error?: { message?: string };
      } | null;
      const id = j?.result?.id;
      if (!res.ok || id === undefined)
        throw new Error(`print service refused: ${j?.error?.message ?? res.status}`);
      return { ref: String(id) };
    },
  };
}

// --- sending paid orders to the printer ---------------------------------------------------

export interface PrintRun {
  sent: number;
  failed: { order_id: string; error: string }[];
}

/** Hand every paid, not-yet-sent printed order to the print service. Safe to run again. */
export async function sendPaidPrints(
  shop: ShopDeps,
  signedDownload: (path: string, filename: string, seconds: number) => Promise<string>,
): Promise<PrintRun> {
  const out: PrintRun = { sent: 0, failed: [] };
  if (shop.print === null) return out;
  const byOrder = new Map<string, PrintJob[]>();
  for (const j of await shop.store.ordersToPrint())
    byOrder.set(j.order_id, [...(byOrder.get(j.order_id) ?? []), j]);
  for (const [orderId, jobs] of byOrder) {
    try {
      const shipTo = jobs[0]!.ship_to;
      if (!shipTo || !shipTo.line1)
        throw new Error("this order has no shipping address");
      const lines = [];
      for (const j of jobs) {
        const path = j.large_path ?? j.web_path;
        lines.push({
          sku: j.partner_sku,
          qty: j.qty,
          fileUrl: await signedDownload(path, "photo.jpg", PRINT_FILE_SECONDS),
        });
      }
      const { ref } = await shop.print.createOrder({
        reference: orderId,
        shipTo,
        lines,
      });
      for (const j of jobs) await shop.store.linePrinted(j.line_id, ref);
      out.sent += jobs.length;
    } catch (e) {
      out.failed.push({
        order_id: orderId,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }
  return out;
}

// --- routes ---------------------------------------------------------------------------------

type Respond = (status: number, body: unknown, cache?: string) => Response;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const KEY = /^[a-z0-9_]{2,40}$/;
const SESSION = /^cs_[A-Za-z0-9_]{8,200}$/;

/** What a visitor sees on a photo's page: whether the shop is open and what it sells. */
export async function shopForPhoto(
  shop: ShopDeps | undefined,
  photo: string,
  respond: Respond,
): Promise<Response> {
  if (!UUID.test(photo)) return respond(404, { open: false });
  if (!shop || shop.payments === null)
    return respond(200, { open: false, reason: "not-connected" });
  const products = await shop.store.offer(photo);
  if (products.length === 0)
    return respond(200, { open: false, reason: "not-for-sale" });
  return respond(200, { open: true, products }, "public, max-age=30");
}

/** The buyer's download, after paying. */
export async function shopDownload(
  shop: ShopDeps | undefined,
  session: string,
  signedDownload: (path: string, filename: string, seconds: number) => Promise<string>,
  respond: Respond,
): Promise<Response> {
  if (!shop || !SESSION.test(session)) return respond(404, { error: "Not found." });
  const d = await shop.store.orderDownload(session);
  if (d === null)
    return respond(404, { error: "No download is ready for this order." });
  let name = d.filename.replace(/[^A-Za-z0-9._-]+/g, "-").slice(0, 120);
  if (!/\.jpe?g$/i.test(name)) name = `${name || "photo"}.jpg`;
  const link = await signedDownload(d.path, name, DOWNLOAD_LINK_SECONDS);
  return respond(200, { url: link });
}

export interface PublicShopCtx {
  respond: Respond;
  signedDownload: (path: string, filename: string, seconds: number) => Promise<string>;
  nowMs: number;
}

/** POST routes a visitor or the payment service calls. Null when the route is not a shop route. */
export async function shopPublicPost(
  route: string,
  req: Request,
  shop: ShopDeps | undefined,
  ctx: PublicShopCtx,
): Promise<Response | null> {
  if (route === "/site/checkout") {
    if (!shop || shop.payments === null)
      return ctx.respond(503, { error: "The shop is not open yet." });
    let b: Record<string, unknown> = {};
    try {
      const j: unknown = await req.json();
      if (j && typeof j === "object" && !Array.isArray(j))
        b = j as Record<string, unknown>;
    } catch {
      /* an empty body is refused below */
    }
    const photo = typeof b["photo"] === "string" ? b["photo"] : "";
    const product = typeof b["product"] === "string" ? b["product"] : "";
    const qty = typeof b["qty"] === "number" ? b["qty"] : 1;
    if (
      !UUID.test(photo) ||
      !KEY.test(product) ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 20
    )
      return ctx.respond(400, {
        error: "Pick a photo, a product and a quantity of 1 to 20.",
      });
    const order = await shop.store.startOrder(photo, product, qty);
    if (order === null)
      return ctx.respond(404, { error: "That is not for sale right now." });
    const checkout = await shop.payments.createCheckout({
      orderId: order.order_id,
      title: order.title,
      qty,
      unitCents: order.total_cents / qty,
      currency: order.currency,
      wantsShipping: order.kind === "printed",
      successUrl: `${shop.returnUrl}?paid={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${shop.returnUrl}?canceled=1`,
    });
    await shop.store.orderSession(order.order_id, checkout.sessionId);
    return ctx.respond(200, { url: checkout.url });
  }
  if (route === "/site/shop-webhook") {
    if (!shop || shop.payments === null)
      return ctx.respond(503, { error: "The shop is not open yet." });
    const raw = await req.text();
    let ev: PaidEvent | null;
    try {
      ev = shop.payments.verifyWebhook(
        raw,
        req.headers.get("stripe-signature"),
        ctx.nowMs,
      );
    } catch {
      // Anyone can post here; only a correctly signed message counts.
      return ctx.respond(400, { error: "Bad signature." });
    }
    if (ev === null) return ctx.respond(200, { ok: true, ignored: true });
    const paid = await shop.store.orderPaid(
      ev.sessionId,
      ev.amountCents,
      ev.email,
      ev.shipTo,
    );
    if (paid !== null && paid.newly_paid)
      await sendPaidPrints(shop, ctx.signedDownload);
    return ctx.respond(200, { ok: true });
  }
  return null;
}

/** The owner's shop routes. Null when the route is not a shop route. */
export async function shopOwner(
  route: string,
  b: Record<string, unknown>,
  shop: ShopDeps | undefined,
  ctx: Pick<PublicShopCtx, "respond" | "signedDownload">,
): Promise<Response | null> {
  if (
    !route.startsWith("/owner/shop") &&
    route !== "/owner/for-sale" &&
    route !== "/owner/product"
  )
    return null;
  if (!shop)
    return ctx.respond(503, { error: "The shop is not set up on this server yet." });
  const overview = async () => ({
    ...(await shop.store.settings()),
    products: await shop.store.products(),
    connected: { payments: shop.payments !== null, print: shop.print !== null },
  });
  if (route === "/owner/shop") return ctx.respond(200, await overview());
  if (route === "/owner/shop-enabled") {
    if (typeof b["enabled"] !== "boolean")
      return ctx.respond(400, { error: "enabled must be true or false." });
    await shop.store.setEnabled(b["enabled"]);
    return ctx.respond(200, await overview());
  }
  if (route === "/owner/for-sale") {
    const list = b["ids"];
    if (
      !Array.isArray(list) ||
      list.length === 0 ||
      list.length > 1000 ||
      !list.every((x) => typeof x === "string" && UUID.test(x)) ||
      typeof b["on"] !== "boolean"
    )
      return ctx.respond(400, { error: "Send ids (photos) and on (true or false)." });
    const changed = await shop.store.setForSale(
      [...new Set(list as string[])],
      b["on"],
    );
    return ctx.respond(200, { changed, ...(await shop.store.settings()) });
  }
  if (route === "/owner/product") {
    const key = typeof b["key"] === "string" ? b["key"] : "";
    const price = b["price_cents"] === undefined ? null : b["price_cents"];
    const active = b["active"] === undefined ? null : b["active"];
    const sku = b["partner_sku"] === undefined ? null : b["partner_sku"];
    if (
      !KEY.test(key) ||
      (price !== null &&
        !(
          Number.isInteger(price) &&
          (price as number) >= 100 &&
          (price as number) <= 100000
        )) ||
      (active !== null && typeof active !== "boolean") ||
      (sku !== null && typeof sku !== "string")
    )
      return ctx.respond(400, {
        error:
          "Send a product key and a price in cents ($1 to $1,000), active, or a print code.",
      });
    await shop.store.setProduct(
      key,
      price as number | null,
      active as boolean | null,
      sku as string | null,
    );
    return ctx.respond(200, await overview());
  }
  if (route === "/owner/shop-print") {
    // Re-send anything paid that did not reach the print service the first time.
    const run = await sendPaidPrints(shop, ctx.signedDownload);
    return ctx.respond(200, run);
  }
  return null;
}
