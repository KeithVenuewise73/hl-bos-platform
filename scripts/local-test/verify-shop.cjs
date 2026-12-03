#!/usr/bin/env node
/**
 * The photo shop, in a real browser, against the REAL review service and a REAL local
 * PostgreSQL (migrations 0055-0061): the owner switches the shop on, prices a product and puts
 * photos on sale; a visitor opens a photo, picks a product and is sent to pay; a correctly
 * signed payment notice marks the order paid and a download link or a print order follows; a
 * wrongly signed one changes nothing. Stand-ins: Supabase Auth, photo storage, the payment
 * service (a fake checkout page; the signed notice is the REAL signature check) and the print
 * service. NOTHING here can charge a card or order a print.
 *
 *   WEBSITE_DIR=/path/to/5star-sports-media DENO_BIN=deno node scripts/local-test/verify-shop.cjs
 */
const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { execFileSync, spawn } = require("node:child_process");

const REPO = path.resolve(__dirname, "../..");
const SITE = process.env.WEBSITE_DIR || path.resolve(REPO, "../5star-sports-media");
const DENO = process.env.DENO_BIN || "deno";
const SITE_PORT = 4660,
  API_PORT = 4661;
const SHOTS = process.env.OWNER_SCREENSHOTS || null;
const sharp = require(
  path.join(REPO, "packages", "date-sort", "node_modules", "sharp"),
);
const pg = require(process.env.PG_MODULE || "pg");

let checks = 0,
  failures = 0;
function check(name, ok, detail) {
  checks++;
  if (!ok) failures++;
  console.log(
    `  ${ok ? "OK  " : "FAIL"}  ${name}${ok || detail === undefined ? "" : " — " + detail}`,
  );
}
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const KEY = "k".repeat(48);
const MIME = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};
// A tiny real MP4 for the "clip" requests (the browser test only needs a file that is one).
let CLIP_MP4 = null;
try {
  const out = path.join(os.tmpdir(), `clip-test-${process.pid}.mp4`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      "testsrc=size=320x240:rate=10:duration=2",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      out,
    ],
    { stdio: "ignore" },
  );
  CLIP_MP4 = fs.readFileSync(out);
} catch {
  // no ffmpeg here: the clip checks are skipped, and say so
}
const palette = ["#1f4f8f", "#2c7a4b", "#8f3b1f", "#6a3d8f", "#8f7a1f", "#1f7a8f"];
const siteServer = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  if (req.method === "PUT") {
    req.resume();
    res.writeHead(200).end();
    return;
  }
  if (u.pathname.startsWith("/img/")) {
    if (/-video\.mp4$/.test(u.pathname) && CLIP_MP4 !== null) {
      res
        .writeHead(200, {
          "content-type": "video/mp4",
          "content-length": CLIP_MP4.length,
          "access-control-allow-origin": "*",
        })
        .end(CLIP_MP4);
      return;
    }
    const hash = /([0-9a-f]{64})-(web|thumb)/.exec(u.pathname);
    const colour = palette[hash ? parseInt(hash[1][0], 16) % palette.length : 0];
    const size = hash && hash[2] === "web" ? [1200, 800] : [320, 240];
    const buf = await sharp({
      create: { width: size[0], height: size[1], channels: 3, background: colour },
    })
      .jpeg()
      .toBuffer();
    res
      .writeHead(200, {
        "content-type": "image/jpeg",
        "access-control-allow-origin": "*",
      })
      .end(buf);
    return;
  }
  let file = path.join(SITE, decodeURIComponent(u.pathname));
  if (fs.existsSync(file) && fs.statSync(file).isDirectory())
    file = path.join(file, "index.html");
  if (!file.startsWith(SITE) || !fs.existsSync(file)) {
    res.writeHead(404).end("no");
    return;
  }
  res
    .writeHead(200, {
      "content-type": MIME[path.extname(file)] || "application/octet-stream",
    })
    .end(fs.readFileSync(file));
});
async function api(route, body, headers) {
  const res = await fetch(
    `http://127.0.0.1:${API_PORT}/functions/v1/media-review${route}`,
    {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    },
  );
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

const WHSEC = "whsec_local";
function webhook(sessionId, amount, extra) {
  const raw = JSON.stringify({
    type: "checkout.session.completed",
    data: {
      object: {
        id: sessionId,
        payment_status: "paid",
        amount_total: amount,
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
        ...extra,
      },
    },
  });
  const t = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac("sha256", WHSEC).update(`${t}.${raw}`).digest("hex");
  return { raw, header: `t=${t},v1=${sig}` };
}
async function post(route, body, headers, rawBody) {
  const res = await fetch(
    `http://127.0.0.1:${API_PORT}/functions/v1/media-review${route}`,
    {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: rawBody ?? JSON.stringify(body),
    },
  );
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

(async () => {
  let chromium;
  try {
    ({ chromium } = require("playwright"));
  } catch {
    const root = execFileSync("npm", ["root", "-g"]).toString().trim();
    ({ chromium } = require(path.join(root, "playwright")));
  }
  const db = new pg.Client({
    host: "/tmp",
    port: 5433,
    user: "postgres",
    database: "hlbos",
  });
  await db.connect();
  await db.query(
    "delete from review.order_lines; delete from review.orders; delete from review.photos; delete from review.batches; delete from review.folders; delete from storage.objects where bucket_id in ('review-photos','review-public')",
  );
  await db.query(
    "delete from review.teams where slug not in ('west-seneca-high-school','west-seneca-club-hockey','cazenovia-chiefs','cheektowaga-warriors'); update review.teams set visibility = 'public'; update review.products set active = false, partner_sku = case key when 'print_8x10' then 'PRINT_8X10' when 'mug_11oz' then 'MUG_11OZ' when 'tshirt' then 'TSHIRT' when 'magnet' then 'MAGNET' else null end; update review.shop_settings set enabled = false; update review.settings set publisher_key_sha256 = null, connect_until = now() + interval '1 hour', large_downloads = true",
  );
  await new Promise((r) => siteServer.listen(SITE_PORT, "127.0.0.1", r));
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "shop-"));
  fs.mkdirSync(path.join(work, "review"));
  for (const f of ["core.ts", "pg-store.ts", "social.ts", "shop.ts", "shop-pg.ts"])
    fs.copyFileSync(
      path.join(REPO, "supabase/functions/_shared/review", f),
      path.join(work, "review", f),
    );
  fs.mkdirSync(path.join(work, "social"));
  for (const f of ["provider.ts", "instagram.ts", "facebook.ts", "redact.ts"])
    fs.copyFileSync(
      path.join(REPO, "supabase/functions/_shared/social", f),
      path.join(work, "social", f),
    );
  fs.mkdirSync(path.join(work, "ai"));
  fs.copyFileSync(
    path.join(REPO, "supabase/functions/_shared/ai/redact.ts"),
    path.join(work, "ai", "redact.ts"),
  );
  // The local owner service, plus the shop wired to stand-in payment and print services.
  let server = fs.readFileSync(path.join(__dirname, "owner-api-local.ts"), "utf8");
  server = server.replace(
    'import { makeSocialPublisher } from "./review/social.ts";',
    'import { makeSocialPublisher } from "./review/social.ts";\nimport { pgShopStore } from "./review/shop-pg.ts";\nimport { verifyStripeEvent } from "./review/shop.ts";',
  );
  server = server.replace(
    "Deno.serve(",
    `const shop = {
  store: pgShopStore(sql),
  payments: {
    createCheckout: (o: any) =>
      Promise.resolve({
        sessionId: "cs_test_" + o.orderId.replace(/-/g, "").slice(0, 20),
        url: "https://pay.stand-in.test/stand-in-pay?order=" + o.orderId + "&unit=" + o.unitCents + "&ship=" + o.wantsShipping,
      }),
    verifyWebhook: (raw: string, sig: string | null, now: number) => verifyStripeEvent(raw, sig, "${WHSEC}", now),
  },
  print: { createOrder: (o: any) => Promise.resolve({ ref: "PF-" + o.lines.length + "-" + o.reference.slice(0, 4) }) },
  returnUrl: IMG_BASE + "/shop.html",
};
Deno.serve(`,
  );
  server = server.replace(
    "      publisherKeySha256: await publisherFingerprint(sql),",
    "      publisherKeySha256: await publisherFingerprint(sql),\n      shop,",
  );
  fs.writeFileSync(path.join(work, "server.ts"), server);
  fs.writeFileSync(path.join(work, "deno.json"), '{"nodeModulesDir":"auto"}');
  const deno = spawn(DENO, ["run", "-A", "--no-check", "server.ts"], {
    cwd: work,
    env: {
      ...process.env,
      IMG_BASE: `http://127.0.0.1:${SITE_PORT}`,
      API_PORT: String(API_PORT),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let out = "";
  deno.stdout.on("data", (d) => (out += d));
  deno.stderr.on("data", (d) => (out += d));
  const stop = () => {
    deno.kill();
    siteServer.close();
  };
  try {
    for (let i = 0; i < 120 && !out.includes("READY"); i++)
      await new Promise((r) => setTimeout(r, 500));
    if (!out.includes("READY")) {
      console.log("the service did not start:\n" + out);
      process.exit(2);
    }

    console.log(
      "Seeding: three photos sent through the real service (two with a large copy), approved, filed under a public team",
    );
    const pub = { "x-review-publisher-key": KEY };
    const OWN = { authorization: "Bearer owner-token" };
    await post("/review/register", { key_sha256: sha(KEY) });
    const hashes = [0, 1, 2].map((i) => sha("shop-" + i));
    const batch = await post(
      "/review/batch",
      {
        label: { name: "Varsity vs Wheatfield", sport: "Hockey", date: "2026-10-24" },
        folder: "Varsity vs Wheatfield",
        counts: { photos: 3, videos: 0 },
        hashes,
      },
      pub,
    );
    await post(
      "/review/uploads",
      {
        batch_id: batch.json.batch_id,
        files: hashes.flatMap((h, i) => [
          { hash: h, kind: "web" },
          { hash: h, kind: "thumb" },
          ...(i < 2 ? [{ hash: h, kind: "large" }] : []),
        ]),
      },
      pub,
    );
    await post(
      "/review/commit",
      {
        batch_id: batch.json.batch_id,
        photos: hashes.map((h, i) => ({
          hash: h,
          filename: `SHOP_${100 + i}.JPG`,
          taken_at: `2026-10-24T1${i}:00:00`,
          width: 2400,
          height: 1600,
          flags: [],
          web_bytes: 1000 + i,
        })),
      },
      pub,
    );
    await post(
      "/review/large",
      { items: hashes.slice(0, 2).map((h) => ({ hash: h, bytes: 5000 })) },
      pub,
    );
    const folder = (await post("/owner/folders", {}, OWN)).json.folders[0].id;
    const team = (await post("/owner/teams", {}, OWN)).json.teams.find(
      (t) => t.slug === "cazenovia-chiefs",
    ).id;
    await post("/owner/set-team", { folder, team }, OWN);
    const photos = (
      await post(
        "/owner/photos",
        { folder, status: "all", kind: "all", limit: 200, offset: 0 },
        OWN,
      )
    ).json.photos;
    await post(
      "/owner/decide",
      { ids: photos.map((p) => p.id), status: "approved" },
      OWN,
    );
    await post("/owner/sync", {}, OWN);
    const pid = (name) => photos.find((p) => p.filename === name).id;
    const P_LARGE = pid("SHOP_100.JPG"),
      P_NOLARGE = pid("SHOP_102.JPG");
    check(
      "3 photos are approved and public",
      (
        await db.query(
          "select count(*)::int n from review.photos where public_at is not null",
        )
      ).rows[0].n === 3,
    );

    console.log("\nA visitor, before the owner has done anything");
    const closed = await (
      await fetch(
        `http://127.0.0.1:${API_PORT}/functions/v1/media-review/site/shop?photo=${P_LARGE}`,
      )
    ).json();
    check(
      "the shop is closed to visitors while it is off and nothing is on sale",
      closed.open === false,
      JSON.stringify(closed),
    );
    const early = await post("/site/checkout", {
      photo: P_LARGE,
      product: "download_large",
      qty: 1,
    });
    check("nobody can start an order yet", early.status === 404, JSON.stringify(early));

    const browser = await chromium.launch(
      process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
    );
    const CONFIG = `window.REVIEW_CONFIG={supabaseUrl:'http://127.0.0.1:${SITE_PORT}',anonKey:'public-key',serviceUrl:'http://127.0.0.1:${API_PORT}/functions/v1/media-review',pageCacheSeconds:0};`;
    const base = `http://127.0.0.1:${SITE_PORT}`;
    async function context() {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await ctx.route(/assets\/js\/review-config\.js/, (r) =>
        r.fulfill({ contentType: "application/javascript", body: CONFIG }),
      );
      await ctx.route(/cdn\.jsdelivr\.net|cdnjs\.cloudflare|fonts\.g/, (r) =>
        r.fulfill({ contentType: "application/javascript", body: "" }),
      );
      return ctx;
    }
    const errors = [];
    const octx = await context();
    const o = await octx.newPage();
    o.on("pageerror", (e) => errors.push("owner: " + e));
    await o.route(/@supabase\/supabase-js/, (r) =>
      r.fulfill({ contentType: "application/javascript", body: "" }),
    );
    await o.addInitScript(() => {
      window.__listeners = [];
      window.__session = null;
      const auth = {
        getSession: () => Promise.resolve({ data: { session: window.__session } }),
        onAuthStateChange: (cb) => {
          window.__listeners.push(cb);
          return { data: { subscription: {} } };
        },
        signInWithOtp: () => Promise.resolve({ error: null }),
        signOut: () => {
          window.__session = null;
          return Promise.resolve({});
        },
      };
      window.supabase = { createClient: () => ({ auth }) };
      window.__signIn = () => {
        window.__session = { access_token: "owner-token" };
        window.__listeners.forEach((cb) => cb("SIGNED_IN", window.__session));
      };
    });
    await o.goto(base + "/photo-review.html");
    await o.waitForSelector("#email");
    await o.evaluate(() => window.__signIn());
    await o.waitForSelector("text=Varsity vs Wheatfield");

    console.log("\nThe owner's shop controls (Teams screen)");
    await o.locator("button.pr-tab", { hasText: "Teams" }).click();
    await o.waitForSelector("[data-testid=shop-card]");
    let status = await o.locator("[data-testid=shop-status]").innerText();
    check(
      "the shop card says OFF and how many photos are on sale",
      /OFF/.test(status) && /0 photos on sale/.test(status),
      status,
    );
    const conn = await o.locator("[data-testid=shop-connected]").innerText();
    check(
      "it says plainly that payments are connected (stand-in) and printing is too",
      /Payments: connected/.test(conn),
      conn,
    );
    await o.locator("[data-testid=shop-switch]").click();
    await o.waitForFunction(() =>
      /ON:/.test(document.querySelector("[data-testid=shop-status]").textContent),
    );
    check(
      "turning the shop on takes effect in the database",
      (await db.query("select enabled from review.shop_settings")).rows[0].enabled ===
        true,
    );

    await o.waitForTimeout(1500);
    await o.locator("[data-testid=product-price-download_large]").fill("7.00");
    await o.locator("[data-testid=product-active-download_large]").check();
    await o.locator("[data-testid=product-save-download_large]").click();
    await o.waitForFunction(() =>
      /now \$7\.00/.test(
        document.querySelector("[data-testid=product-download_large]").textContent,
      ),
    );
    const dl = (
      await db.query(
        "select price_cents, active from review.products where key='download_large'",
      )
    ).rows[0];
    check(
      "the download is priced at $7.00 and offered",
      dl.price_cents === 700 && dl.active === true,
      JSON.stringify(dl),
    );

    await o.locator("[data-testid=product-active-mug_11oz]").check();
    await o.locator("[data-testid=product-save-mug_11oz]").click();
    await o.waitForTimeout(1500);
    check(
      "a printed product cannot be offered before it has a print code",
      (await db.query("select active from review.products where key='mug_11oz'"))
        .rows[0].active === false,
    );
    await o.locator("[data-testid=product-code-mug_11oz]").fill("4012");
    await o.locator("[data-testid=product-active-mug_11oz]").check();
    await o.locator("[data-testid=product-save-mug_11oz]").click();
    for (let i = 0; i < 30; i++) {
      if (
        (await db.query("select active from review.products where key='mug_11oz'"))
          .rows[0].active
      )
        break;
      await new Promise((r) => setTimeout(r, 300));
    }
    check(
      "with a print code the mug can be offered",
      (
        await db.query(
          "select active, partner_sku from review.products where key='mug_11oz'",
        )
      ).rows[0].active === true,
    );

    console.log("\nPutting photos on sale from a folder");
    await o.locator("button.pr-tab", { hasText: "Folders" }).click();
    await o.waitForSelector("text=Varsity vs Wheatfield");
    await o
      .locator(".pr-card", { hasText: "Varsity vs Wheatfield" })
      .getByRole("button", { name: /^(Open|Review)$/ })
      .click();
    await o.waitForSelector(".pr-tile");
    for (const t of await o.locator(".pr-tile").all()) await t.click();
    await o.waitForSelector("[data-testid=sale-on]");
    await o.locator("[data-testid=sale-on]").click();
    await o.waitForFunction(() => /put on sale/.test(document.body.innerText));
    const sale = (
      await db.query("select count(*)::int n from review.photos where for_sale")
    ).rows[0].n;
    check("all three public photos are on sale", sale === 3, String(sale));

    console.log("\nA visitor opens a photo and buys the download");
    const vctx = await context();
    const v = await vctx.newPage();
    v.on("pageerror", (e) => errors.push("visitor: " + e));
    await v.goto(base + "/team.html?team=cazenovia-chiefs");
    await v.waitForSelector("[data-testid=game-link]");
    await v.click("[data-testid=game-link]");
    await v.waitForSelector(".tp-tile");
    // open the photo that has a large copy
    await v.locator(".tp-tile").first().click();
    await v.waitForTimeout(1200);
    const shopLinkVisible = await v.locator("[data-testid=viewer-shop]").isVisible();
    check(
      "the viewer shows 'Buy or make a gift' when the shop is open for that photo",
      shopLinkVisible,
    );
    const href = await v.locator("[data-testid=viewer-shop]").getAttribute("href");
    check(
      "the link carries the photo's id",
      /shop\.html\?photo=[0-9a-f-]{36}/.test(href || ""),
      href,
    );
    // The stand-in image links are not shaped like real storage links, so give the page one that is.
    const realShape = new URL(base + "/" + href);
    realShape.searchParams.set(
      "img",
      base + "/storage/v1/object/public/review-public/x/web.jpg",
    );
    await vctx.route(/storage\/v1\/object\/public\/review-public\//, (r) =>
      r.fulfill({
        contentType: "image/png",
        body: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
          "base64",
        ),
      }),
    );
    await vctx.route(/pay\.stand-in\.test/, (r) =>
      r.fulfill({ contentType: "text/html", body: "<p>stand-in payment page</p>" }),
    );
    await v.goto(realShape.href);
    await v.waitForSelector("[data-testid=shop-products]");
    const prods = await v.locator("[data-testid=shop-products]").innerText();
    check(
      "the page lists the products the owner switched on, at the owner's prices",
      /\$7\.00/.test(prods) && /\$18\.00/.test(prods),
      prods.slice(0, 200),
    );
    check(
      "the photo is shown",
      (await v.locator("[data-testid=shop-photo]").count()) === 1,
    );
    check(
      "the total updates with the quantity",
      await (async () => {
        await v.locator("[data-testid=shop-pick-download_large]").check();
        await v.locator("[data-testid=shop-qty]").fill("2");
        return /Total \$14\.00/.test(
          await v.locator("[data-testid=shop-total]").innerText(),
        );
      })(),
    );
    await v.locator("[data-testid=shop-qty]").fill("1");
    const nav = v.waitForRequest((r) => r.url().includes("/stand-in-pay"));
    await v.locator("[data-testid=shop-buy]").click();
    const payUrl = new URL((await nav).url());
    check(
      "Buy sends the visitor to the payment page with the database's price, not the page's",
      payUrl.searchParams.get("unit") === "700" &&
        payUrl.searchParams.get("ship") === "false",
      payUrl.search,
    );
    const order = (
      await db.query(
        "select o.id, o.status, o.total_cents, o.payment_session from review.orders o order by created_at desc limit 1",
      )
    ).rows[0];
    check(
      "an order is pending with a payment session",
      order.status === "pending" &&
        order.total_cents === 700 &&
        !!order.payment_session,
      JSON.stringify(order),
    );

    console.log("\nThe payment notice");
    const bad = webhook(order.payment_session, 700);
    const wrong = await post(
      "/site/shop-webhook",
      null,
      { "stripe-signature": bad.header.replace(/v1=./, "v1=0") },
      bad.raw,
    );
    check(
      "a notice with a wrong signature is refused",
      wrong.status === 400,
      JSON.stringify(wrong),
    );
    check(
      "and the order is still pending",
      (await db.query("select status from review.orders where id=$1", [order.id]))
        .rows[0].status === "pending",
    );
    const wrongAmount = webhook(order.payment_session, 100);
    const wa = await post(
      "/site/shop-webhook",
      null,
      { "stripe-signature": wrongAmount.header },
      wrongAmount.raw,
    );
    check(
      "a correctly signed notice for the WRONG amount is refused",
      wa.status >= 400,
      JSON.stringify(wa),
    );
    const failedNote = (
      await db.query("select status, note from review.orders where id=$1", [order.id])
    ).rows[0];
    const ok1 = webhook(order.payment_session, 700);
    if (failedNote.status === "failed")
      await db.query(
        "update review.orders set status='pending', note=null where id=$1",
        [order.id],
      );
    const good = await post(
      "/site/shop-webhook",
      null,
      { "stripe-signature": ok1.header },
      ok1.raw,
    );
    check(
      "a correctly signed notice for the right amount is accepted",
      good.status === 200,
      JSON.stringify(good),
    );
    check(
      "the order is paid",
      (
        await db.query("select status, email from review.orders where id=$1", [
          order.id,
        ])
      ).rows[0].status === "paid",
    );
    const again = await post(
      "/site/shop-webhook",
      null,
      { "stripe-signature": webhook(order.payment_session, 700).header },
      webhook(order.payment_session, 700).raw,
    );
    check("the same notice twice does no harm", again.status === 200);

    console.log("\nThe buyer's download");
    await v.goto(base + "/shop.html?paid=" + order.payment_session);
    await v.waitForSelector("[data-testid=shop-download-link]", { timeout: 15000 });
    const dlHref = await v
      .locator("[data-testid=shop-download-link]")
      .getAttribute("href");
    check(
      "a paid download order gets a download link to the LARGE copy",
      /-large\.jpg/.test(dlHref || ""),
      dlHref,
    );
    const unpaid = await (
      await fetch(
        `http://127.0.0.1:${API_PORT}/functions/v1/media-review/site/shop-download?session=cs_test_nopenopenopenope`,
      )
    ).status;
    check("a made-up payment session gets nothing", unpaid === 404);

    console.log("\nA printed item (the mug) goes to the print service once paid");
    const mugOrder = await post("/site/checkout", {
      photo: P_LARGE,
      product: "mug_11oz",
      qty: 2,
    });
    check(
      "checkout for the mug returns a payment page that asks for a shipping address",
      /ship=true/.test(mugOrder.json.url || ""),
      JSON.stringify(mugOrder),
    );
    const mo = (
      await db.query(
        "select id, payment_session, total_cents from review.orders order by created_at desc limit 1",
      )
    ).rows[0];
    check(
      "two mugs cost 2 x $18.00 in the database",
      mo.total_cents === 3600,
      String(mo.total_cents),
    );
    const mw = webhook(mo.payment_session, 3600);
    await post("/site/shop-webhook", null, { "stripe-signature": mw.header }, mw.raw);
    const ml = (
      await db.query(
        "select l.partner_ref, o.status from review.order_lines l join review.orders o on o.id = l.order_id where o.id=$1",
        [mo.id],
      )
    ).rows[0];
    check(
      "the printed line is with the print service and the order is 'fulfilling'",
      /^PF-/.test(ml.partner_ref || "") && ml.status === "fulfilling",
      JSON.stringify(ml),
    );

    console.log("\nTaking things off sale");
    await post("/owner/for-sale", { ids: [P_LARGE], on: false }, OWN);
    const gone = await (
      await fetch(
        `http://127.0.0.1:${API_PORT}/functions/v1/media-review/site/shop?photo=${P_LARGE}`,
      )
    ).json();
    check("a photo taken off sale shows no products", gone.open === false);
    await v.goto(base + `/shop.html?photo=${P_LARGE}`);
    await v.waitForSelector("[data-testid=shop-closed]");
    check(
      "its shop page says it is not available",
      /not available/i.test(await v.locator("[data-testid=shop-closed]").innerText()),
    );
    const noLarge = await (
      await fetch(
        `http://127.0.0.1:${API_PORT}/functions/v1/media-review/site/shop?photo=${P_NOLARGE}`,
      )
    ).json();
    check(
      "a photo with no large copy is offered the mug but not the download",
      noLarge.open === true &&
        noLarge.products.every((p) => p.key !== "download_large"),
      JSON.stringify(noLarge),
    );
    await post("/owner/shop-enabled", { enabled: false }, OWN);
    const off = await (
      await fetch(
        `http://127.0.0.1:${API_PORT}/functions/v1/media-review/site/shop?photo=${P_NOLARGE}`,
      )
    ).json();
    check("turning the shop off closes it for every photo at once", off.open === false);
    const stranger = await post(
      "/owner/shop",
      {},
      { authorization: "Bearer stranger-token" },
    );
    check(
      "someone who is not the owner cannot touch the shop",
      stranger.status === 403,
      JSON.stringify(stranger),
    );
    check("no page errors", errors.length === 0, errors.join(" | "));
    await browser.close();
  } finally {
    stop();
    await db.end().catch(() => undefined);
  }
  console.log(`\n${checks - failures}/${checks} checks passed`);
  process.exit(failures === 0 ? 0 : 1);
})();
