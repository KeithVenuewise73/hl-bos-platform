// The photo shop's decisions (Deno), against stand-ins for the payment and print services.
// Self-contained, so it runs offline: `deno test --no-check supabase/functions/tests/`.
// Nothing here can charge a card or order a print: the outside services are fakes.
// The database half (prices, amounts, locked orders) is covered by supabase/tests/61_review_shop.sql.

import { createHmac } from "node:crypto";

import {
  handle,
  type AuthUser,
  type ReviewDeps,
  type ReviewStore,
} from "../_shared/review/core.ts";
import {
  printfulPartner,
  sendPaidPrints,
  shopDownload,
  shopForPhoto,
  shopOwner,
  shopPublicPost,
  stripePayments,
  verifyStripeEvent,
  type PaidEvent,
  type PrintJob,
  type PrintPartner,
  type ShipTo,
  type ShopDeps,
  type ShopOffer,
  type ShopPayments,
  type ShopStore,
  type StartedOrder,
} from "../_shared/review/shop.ts";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error("assertion failed: " + msg);
}
function assertEquals<T>(a: T, b: T, msg: string) {
  if (JSON.stringify(a) !== JSON.stringify(b))
    throw new Error(
      `assertion failed: ${msg} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`,
    );
}

const PHOTO = "11111111-1111-1111-1111-111111111111";
const ORDER = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const SECRET = "whsec_test_secret";
const SHIP: ShipTo = {
  name: "A Buyer",
  line1: "1 Main St",
  city: "Buffalo",
  state: "NY",
  postal_code: "14201",
  country: "US",
};

function respond(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}
const noDownload = (p: string) => Promise.resolve(`https://files.test/${p}`);

function signed(raw: string, t: number, secret = SECRET): string {
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex")}`;
}
function event(
  over: Record<string, unknown> = {},
  type = "checkout.session.completed",
): string {
  return JSON.stringify({
    type,
    data: {
      object: {
        id: "cs_test_abc12345",
        payment_status: "paid",
        amount_total: 1800,
        customer_details: { email: "buyer@example.test", name: "A Buyer" },
        collected_information: {
          shipping_details: {
            name: "A Buyer",
            address: {
              line1: "1 Main St",
              city: "Buffalo",
              state: "NY",
              postal_code: "14201",
              country: "US",
            },
          },
        },
        ...over,
      },
    },
  });
}

class FakeShop implements ShopStore {
  enabled = true;
  offers: ShopOffer[] = [
    {
      key: "mug_11oz",
      title: "11 oz mug",
      kind: "printed",
      price_cents: 1800,
      currency: "usd",
    },
  ];
  started: StartedOrder | null = {
    order_id: ORDER,
    total_cents: 3600,
    currency: "usd",
    title: "11 oz mug",
    kind: "printed",
  };
  sessions: Record<string, string> = {};
  paidCalls: unknown[] = [];
  newlyPaid = true;
  jobs: PrintJob[] = [];
  printed: Record<string, string> = {};
  forSaleCalls: unknown[] = [];
  productCalls: unknown[] = [];
  download: { path: string; filename: string } | null = null;
  settings() {
    return Promise.resolve({
      enabled: this.enabled,
      currency: "usd",
      for_sale: 2,
      public_photos: 10,
    });
  }
  setEnabled(e: boolean) {
    this.enabled = e;
    return Promise.resolve();
  }
  setForSale(ids: string[], on: boolean) {
    this.forSaleCalls.push([ids, on]);
    return Promise.resolve(ids.length);
  }
  setProduct(k: string, p: number | null, a: boolean | null, s: string | null) {
    this.productCalls.push([k, p, a, s]);
    return Promise.resolve();
  }
  products() {
    return Promise.resolve([]);
  }
  offer() {
    return Promise.resolve(this.offers);
  }
  startOrder() {
    return Promise.resolve(this.started);
  }
  orderSession(order: string, session: string) {
    this.sessions[order] = session;
    return Promise.resolve();
  }
  orderPaid(
    session: string,
    amount: number,
    email: string | null,
    ship: ShipTo | null,
  ) {
    this.paidCalls.push([session, amount, email, ship]);
    return Promise.resolve(
      session === "cs_test_abc12345"
        ? { order_id: ORDER, newly_paid: this.newlyPaid }
        : null,
    );
  }
  ordersToPrint() {
    return Promise.resolve(this.jobs);
  }
  linePrinted(line: string, ref: string) {
    this.printed[line] = ref;
    return Promise.resolve();
  }
  orderDownload() {
    return Promise.resolve(this.download);
  }
}

class FakePayments implements ShopPayments {
  checkouts: unknown[] = [];
  createCheckout(o: Parameters<ShopPayments["createCheckout"]>[0]) {
    this.checkouts.push(o);
    return Promise.resolve({
      sessionId: "cs_test_new00001",
      url: "https://pay.test/c/1",
    });
  }
  verifyWebhook(raw: string, sig: string | null, now: number): PaidEvent | null {
    return verifyStripeEvent(raw, sig, SECRET, now);
  }
}

class FakePrint implements PrintPartner {
  orders: unknown[] = [];
  fail = false;
  createOrder(o: Parameters<PrintPartner["createOrder"]>[0]) {
    if (this.fail) return Promise.reject(new Error("print service down"));
    this.orders.push(o);
    return Promise.resolve({ ref: "PF-77" });
  }
}

function shopOf(over: Partial<ShopDeps> = {}) {
  const store = new FakeShop();
  const payments = new FakePayments();
  const print = new FakePrint();
  const shop: ShopDeps = {
    store,
    payments,
    print,
    returnUrl: "https://site.test/shop.html",
    ...over,
  };
  return { store, payments, print, shop };
}

const post = (body: unknown) =>
  new Request("https://x.test/f/media-review/site/checkout", {
    method: "POST",
    body: JSON.stringify(body),
  });

// --- what a visitor sees -------------------------------------------------------------------------

Deno.test(
  "the shop says it is not connected when no payment service is set up",
  async () => {
    const r = await shopForPhoto(undefined, PHOTO, respond);
    assertEquals(
      await r.json(),
      { open: false, reason: "not-connected" },
      "no shop at all",
    );
    const { shop } = shopOf({ payments: null });
    assertEquals(
      await (await shopForPhoto(shop, PHOTO, respond)).json(),
      { open: false, reason: "not-connected" },
      "no payments",
    );
  },
);

Deno.test(
  "a photo that is not for sale shows no products, and a bad id is not found",
  async () => {
    const { store, shop } = shopOf();
    store.offers = [];
    assertEquals(
      await (await shopForPhoto(shop, PHOTO, respond)).json(),
      { open: false, reason: "not-for-sale" },
      "not for sale",
    );
    assertEquals((await shopForPhoto(shop, "nope", respond)).status, 404, "bad id");
  },
);

Deno.test("a photo for sale lists its products", async () => {
  const { shop } = shopOf();
  const j = (await (await shopForPhoto(shop, PHOTO, respond)).json()) as {
    open: boolean;
    products: ShopOffer[];
  };
  assert(
    j.open && j.products.length === 1 && j.products[0]!.key === "mug_11oz",
    "lists the mug",
  );
});

// --- checkout --------------------------------------------------------------------------------------

Deno.test("checkout refuses while no payment service is connected", async () => {
  const { shop } = shopOf({ payments: null });
  const r = await shopPublicPost(
    "/site/checkout",
    post({ photo: PHOTO, product: "mug_11oz", qty: 1 }),
    shop,
    { respond, signedDownload: noDownload, nowMs: 0 },
  );
  assertEquals(r!.status, 503, "503, no order made");
});

Deno.test("checkout takes the price from the order, never from the page", async () => {
  const { store, payments, shop } = shopOf();
  const r = await shopPublicPost(
    "/site/checkout",
    post({ photo: PHOTO, product: "mug_11oz", qty: 2, price_cents: 1 }),
    shop,
    { respond, signedDownload: noDownload, nowMs: 0 },
  );
  assertEquals(r!.status, 200, "ok");
  const c = payments.checkouts[0] as {
    unitCents: number;
    qty: number;
    wantsShipping: boolean;
    successUrl: string;
  };
  assertEquals(
    c.unitCents,
    1800,
    "unit price from the database order (3600 / 2), not the page's 1",
  );
  assertEquals(c.qty, 2, "quantity");
  assert(c.wantsShipping, "a printed item asks for an address");
  assert(
    c.successUrl.includes("{CHECKOUT_SESSION_ID}"),
    "returns the session so the download can be found",
  );
  assertEquals(
    store.sessions[ORDER],
    "cs_test_new00001",
    "the payment session is attached to the order",
  );
});

Deno.test("checkout refuses a bad request, and something not on offer", async () => {
  const { store, shop } = shopOf();
  const ctx = { respond, signedDownload: noDownload, nowMs: 0 };
  assertEquals(
    (await shopPublicPost(
      "/site/checkout",
      post({ photo: "x", product: "mug_11oz", qty: 1 }),
      shop,
      ctx,
    ))!.status,
    400,
    "bad photo",
  );
  assertEquals(
    (await shopPublicPost(
      "/site/checkout",
      post({ photo: PHOTO, product: "mug_11oz", qty: 0 }),
      shop,
      ctx,
    ))!.status,
    400,
    "zero quantity",
  );
  assertEquals(
    (await shopPublicPost(
      "/site/checkout",
      post({ photo: PHOTO, product: "mug_11oz", qty: 21 }),
      shop,
      ctx,
    ))!.status,
    400,
    "too many",
  );
  store.started = null;
  assertEquals(
    (await shopPublicPost(
      "/site/checkout",
      post({ photo: PHOTO, product: "mug_11oz", qty: 1 }),
      shop,
      ctx,
    ))!.status,
    404,
    "not on offer",
  );
});

// --- trusting a payment ---------------------------------------------------------------------------------

Deno.test(
  "a correctly signed payment is recorded and sends the printed item",
  async () => {
    const { store, print, shop } = shopOf();
    store.jobs = [
      {
        order_id: ORDER,
        line_id: "l1",
        photo_id: PHOTO,
        web_path: "b/h-web.jpg",
        large_path: "b/h-large.jpg",
        partner_sku: "4012",
        qty: 1,
        ship_to: SHIP,
      },
    ];
    const raw = event();
    const now = 1_800_000_000_000;
    const req = new Request("https://x.test/f/media-review/site/shop-webhook", {
      method: "POST",
      body: raw,
      headers: { "stripe-signature": signed(raw, now / 1000) },
    });
    const r = await shopPublicPost("/site/shop-webhook", req, shop, {
      respond,
      signedDownload: noDownload,
      nowMs: now,
    });
    assertEquals(r!.status, 200, "accepted");
    assertEquals(
      (store.paidCalls[0] as unknown[]).slice(0, 3),
      ["cs_test_abc12345", 1800, "buyer@example.test"],
      "recorded the paid amount in cents",
    );
    assertEquals(
      store.printed["l1"],
      "PF-77",
      "the printed line is recorded with the print order number",
    );
    const o = print.orders[0] as { lines: { fileUrl: string }[] };
    assert(o.lines[0]!.fileUrl.includes("h-large.jpg"), "prints from the large copy");
  },
);

Deno.test(
  "a payment notice with a wrong or old signature is refused and changes nothing",
  async () => {
    const { store, shop } = shopOf();
    const raw = event();
    const now = 1_800_000_000_000;
    const mk = (sig: string) =>
      new Request("https://x.test/f/m/site/shop-webhook", {
        method: "POST",
        body: raw,
        headers: { "stripe-signature": sig },
      });
    const ctx = { respond, signedDownload: noDownload, nowMs: now };
    assertEquals(
      (await shopPublicPost(
        "/site/shop-webhook",
        mk(signed(raw, now / 1000, "whsec_other")),
        shop,
        ctx,
      ))!.status,
      400,
      "wrong secret",
    );
    assertEquals(
      (await shopPublicPost(
        "/site/shop-webhook",
        mk(signed(raw, now / 1000 - 3600)),
        shop,
        ctx,
      ))!.status,
      400,
      "an hour old",
    );
    assertEquals(
      (await shopPublicPost(
        "/site/shop-webhook",
        mk(signed(raw + " ", now / 1000)),
        shop,
        ctx,
      ))!.status,
      400,
      "body changed after signing",
    );
    assertEquals(
      (await shopPublicPost(
        "/site/shop-webhook",
        new Request("https://x.test/f/m/site/shop-webhook", {
          method: "POST",
          body: raw,
        }),
        shop,
        ctx,
      ))!.status,
      400,
      "no signature",
    );
    assertEquals(store.paidCalls.length, 0, "nothing was recorded");
  },
);

Deno.test("events that are not a completed payment are ignored", () => {
  const now = 1_800_000_000_000;
  const raw = event({}, "charge.refunded");
  assertEquals(
    verifyStripeEvent(raw, signed(raw, now / 1000), SECRET, now),
    null,
    "other event types",
  );
  const unpaid = event({ payment_status: "unpaid" });
  assertEquals(
    verifyStripeEvent(unpaid, signed(unpaid, now / 1000), SECRET, now),
    null,
    "not paid yet",
  );
});

Deno.test("a repeated payment notice does not print the order twice", async () => {
  const { store, print, shop } = shopOf();
  store.newlyPaid = false;
  store.jobs = [
    {
      order_id: ORDER,
      line_id: "l1",
      photo_id: PHOTO,
      web_path: "w",
      large_path: null,
      partner_sku: "4012",
      qty: 1,
      ship_to: SHIP,
    },
  ];
  const raw = event();
  const now = 1_800_000_000_000;
  const req = new Request("https://x.test/f/m/site/shop-webhook", {
    method: "POST",
    body: raw,
    headers: { "stripe-signature": signed(raw, now / 1000) },
  });
  assertEquals(
    (await shopPublicPost("/site/shop-webhook", req, shop, {
      respond,
      signedDownload: noDownload,
      nowMs: now,
    }))!.status,
    200,
    "still answers ok",
  );
  assertEquals(print.orders.length, 0, "no second print order");
});

// --- the print service -------------------------------------------------------------------------------------

Deno.test(
  "a print failure is reported and the line stays unsent, so it can be retried",
  async () => {
    const { store, print, shop } = shopOf();
    print.fail = true;
    store.jobs = [
      {
        order_id: ORDER,
        line_id: "l1",
        photo_id: PHOTO,
        web_path: "w",
        large_path: null,
        partner_sku: "4012",
        qty: 1,
        ship_to: SHIP,
      },
    ];
    const run = await sendPaidPrints(shop, noDownload);
    assertEquals(run.sent, 0, "none sent");
    assertEquals(run.failed.length, 1, "one failure reported");
    assertEquals(
      Object.keys(store.printed).length,
      0,
      "the line is not marked printed",
    );
  },
);

Deno.test("an order with no shipping address is not sent and says why", async () => {
  const { store, shop } = shopOf();
  store.jobs = [
    {
      order_id: ORDER,
      line_id: "l1",
      photo_id: PHOTO,
      web_path: "w",
      large_path: null,
      partner_sku: "4012",
      qty: 1,
      ship_to: null,
    },
  ];
  const run = await sendPaidPrints(shop, noDownload);
  assert(run.failed[0]!.error.includes("no shipping address"), "plain reason");
});

Deno.test("with no print service connected, nothing is sent", async () => {
  const { store, shop } = shopOf({ print: null });
  store.jobs = [
    {
      order_id: ORDER,
      line_id: "l1",
      photo_id: PHOTO,
      web_path: "w",
      large_path: null,
      partner_sku: "4012",
      qty: 1,
      ship_to: SHIP,
    },
  ];
  assertEquals((await sendPaidPrints(shop, noDownload)).sent, 0, "nothing sent");
});

// --- the outside services' own request formats ------------------------------------------------------------------

Deno.test(
  "the Stripe adapter sends the order, the amount in cents and a key that stops double checkouts",
  async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    const fetcher = ((url: string, init: RequestInit) => {
      seen = { url, init };
      return Promise.resolve(
        new Response(
          JSON.stringify({ id: "cs_live_1", url: "https://checkout.test/1" }),
          { status: 200 },
        ),
      );
    }) as unknown as typeof fetch;
    const p = stripePayments({
      secretKey: "sk_test_x",
      webhookSecret: SECRET,
      fetcher,
    });
    const out = await p.createCheckout({
      orderId: ORDER,
      title: "Mug",
      qty: 2,
      unitCents: 1800,
      currency: "usd",
      wantsShipping: true,
      successUrl: "https://s/ok",
      cancelUrl: "https://s/no",
    });
    assertEquals(
      out,
      { sessionId: "cs_live_1", url: "https://checkout.test/1" },
      "returns the session",
    );
    const s = seen as unknown as { url: string; init: RequestInit };
    assertEquals(
      s.url,
      "https://api.stripe.com/v1/checkout/sessions",
      "stripe checkout endpoint",
    );
    const h = s.init.headers as Record<string, string>;
    assertEquals(h["idempotency-key"], `order-${ORDER}`, "idempotency key");
    assertEquals(h["authorization"], "Bearer sk_test_x", "bearer key");
    const body = (s.init.body as URLSearchParams).toString();
    assert(body.includes("unit_amount%5D=1800"), "unit amount in cents");
    assert(body.includes("shipping_address_collection"), "asks for a shipping address");
  },
);

Deno.test("the Stripe adapter reports a refusal in plain words", async () => {
  const fetcher = (() =>
    Promise.resolve(
      new Response(JSON.stringify({ error: { message: "Invalid API Key" } }), {
        status: 401,
      }),
    )) as unknown as typeof fetch;
  const p = stripePayments({ secretKey: "bad", webhookSecret: SECRET, fetcher });
  let msg = "";
  try {
    await p.createCheckout({
      orderId: ORDER,
      title: "x",
      qty: 1,
      unitCents: 500,
      currency: "usd",
      wantsShipping: false,
      successUrl: "a",
      cancelUrl: "b",
    });
  } catch (e) {
    msg = String(e);
  }
  assert(msg.includes("Invalid API Key"), "carries the service's own reason");
});

Deno.test(
  "the print adapter creates a DRAFT order and refuses a print code that is not a number",
  async () => {
    let url = "";
    const fetcher = ((u: string) => {
      url = u;
      return Promise.resolve(
        new Response(JSON.stringify({ result: { id: 991 } }), { status: 200 }),
      );
    }) as unknown as typeof fetch;
    const p = printfulPartner({ token: "t", fetcher });
    const out = await p.createOrder({
      reference: ORDER,
      shipTo: SHIP,
      lines: [{ sku: "4012", qty: 1, fileUrl: "https://f/1.jpg" }],
    });
    assertEquals(out, { ref: "991" }, "the print service's order number");
    assert(
      url.includes("confirm=false"),
      "a draft: nothing prints until the owner confirms it",
    );
    let msg = "";
    try {
      await p.createOrder({
        reference: ORDER,
        shipTo: SHIP,
        lines: [{ sku: "MUG", qty: 1, fileUrl: "x" }],
      });
    } catch (e) {
      msg = String(e);
    }
    assert(
      msg.includes("not a number"),
      "a bad print code is refused before anything is sent",
    );
  },
);

// --- the buyer's download -------------------------------------------------------------------------------------------

Deno.test(
  "a download link is given only for a paid order with a download",
  async () => {
    const { store, shop } = shopOf();
    assertEquals(
      (await shopDownload(shop, "cs_test_abc12345", noDownload, respond)).status,
      404,
      "nothing paid, nothing to download",
    );
    store.download = { path: "b/h-large.jpg", filename: "IMG 1.JPG" };
    const r = await shopDownload(shop, "cs_test_abc12345", noDownload, respond);
    assertEquals(r.status, 200, "ready");
    assert(
      ((await r.json()) as { url: string }).url.includes("h-large.jpg"),
      "points at the large copy",
    );
    assertEquals(
      (await shopDownload(shop, "not a session", noDownload, respond)).status,
      404,
      "a made-up id is not found",
    );
    assertEquals(
      (await shopDownload(undefined, "cs_test_abc12345", noDownload, respond)).status,
      404,
      "no shop, no download",
    );
  },
);

// --- the owner's controls -----------------------------------------------------------------------------------------------

Deno.test(
  "the owner can switch the shop, put photos on sale and set a product",
  async () => {
    const { store, shop } = shopOf();
    const ctx = { respond, signedDownload: noDownload };
    const on = await shopOwner("/owner/shop-enabled", { enabled: false }, shop, ctx);
    assertEquals(store.enabled, false, "switched off");
    assertEquals(on!.status, 200, "ok");
    assertEquals(
      (await shopOwner("/owner/shop-enabled", { enabled: "yes" }, shop, ctx))!.status,
      400,
      "on or off only",
    );
    assertEquals(
      (await shopOwner("/owner/for-sale", { ids: [PHOTO], on: true }, shop, ctx))!
        .status,
      200,
      "on sale",
    );
    assertEquals(store.forSaleCalls.length, 1, "asked the database");
    assertEquals(
      (await shopOwner("/owner/for-sale", { ids: ["bad"], on: true }, shop, ctx))!
        .status,
      400,
      "bad ids refused",
    );
    assertEquals(
      (await shopOwner(
        "/owner/product",
        { key: "mug_11oz", price_cents: 2000, active: true, partner_sku: "4012" },
        shop,
        ctx,
      ))!.status,
      200,
      "product set",
    );
    assertEquals(
      store.productCalls[0],
      ["mug_11oz", 2000, true, "4012"],
      "passed through",
    );
    assertEquals(
      (await shopOwner(
        "/owner/product",
        { key: "mug_11oz", price_cents: 50 },
        shop,
        ctx,
      ))!.status,
      400,
      "a price under a dollar is refused",
    );
  },
);

Deno.test(
  "the owner's overview says plainly what is and is not connected",
  async () => {
    const { shop } = shopOf({ payments: null, print: null });
    const j = (await (await shopOwner("/owner/shop", {}, shop, {
      respond,
      signedDownload: noDownload,
    }))!.json()) as {
      connected: { payments: boolean; print: boolean };
    };
    assertEquals(j.connected, { payments: false, print: false }, "nothing connected");
  },
);

Deno.test("routes outside the shop are not the shop's", async () => {
  const { shop } = shopOf();
  assertEquals(
    await shopOwner("/owner/folders", {}, shop, {
      respond,
      signedDownload: noDownload,
    }),
    null,
    "owner route",
  );
  assertEquals(
    await shopPublicPost("/site/interest", post({}), shop, {
      respond,
      signedDownload: noDownload,
      nowMs: 0,
    }),
    null,
    "public route",
  );
});

// --- wired into the service ----------------------------------------------------------------------------------------------

Deno.test(
  "through the service: a visitor can ask about the shop, and the owner routes need the owner",
  async () => {
    const OWNER: AuthUser = {
      id: "99999999-9999-9999-9999-999999999999",
      email: "owner@example.test",
    };
    const { shop } = shopOf();
    const deps: ReviewDeps = {
      store: {} as ReviewStore,
      files: { signedDownload: noDownload } as unknown as ReviewDeps["files"],
      publisherKeySha256: null,
      ownerEmails: [OWNER.email],
      verifyUser: (t) => Promise.resolve(t === "good" ? OWNER : null),
      shop,
    };
    const base = "https://x.test/functions/v1/media-review";
    const open = await handle(new Request(`${base}/site/shop?photo=${PHOTO}`), deps);
    assertEquals(
      ((await open.json()) as { open: boolean }).open,
      true,
      "a visitor sees the offer",
    );
    const noAuth = await handle(
      new Request(`${base}/owner/shop`, { method: "POST", body: "{}" }),
      deps,
    );
    assertEquals(noAuth.status, 401, "the owner's shop screen needs a sign-in");
    const owner = await handle(
      new Request(`${base}/owner/shop`, {
        method: "POST",
        body: "{}",
        headers: { authorization: "Bearer good" },
      }),
      deps,
    );
    assertEquals(owner.status, 200, "the owner gets it");
    const notShop = await handle(new Request(`${base}/site/shop?photo=${PHOTO}`), {
      ...deps,
      shop: undefined,
    });
    assertEquals(
      ((await notShop.json()) as { open: boolean }).open,
      false,
      "no shop configured: closed, not an error",
    );
  },
);
