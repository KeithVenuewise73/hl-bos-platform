// The ShopStore over Postgres: one call per migration-0061 function.
// deno-lint-ignore-file no-explicit-any
import type { ShopStore } from "./shop.ts";

export function pgShopStore(sql: any): ShopStore {
  return {
    async settings() {
      const r =
        await sql`select enabled, currency, for_sale::int, public_photos::int from review.shop_settings()`;
      return r[0];
    },
    async setEnabled(enabled) {
      await sql`select review.set_shop_enabled(${enabled})`;
    },
    async setForSale(ids, on) {
      const r = await sql`select review.set_for_sale(${ids}::uuid[], ${on}) as n`;
      return Number(r[0].n);
    },
    async setProduct(key, priceCents, active, partnerSku) {
      await sql`select review.set_product(${key}, ${priceCents}::int, ${active}::boolean, ${partnerSku}::text)`;
    },
    async products() {
      return [
        ...(await sql`select key, title, kind, price_cents, partner_sku, active from review.shop_products()`),
      ];
    },
    async offer(photo) {
      return [
        ...(await sql`select key, title, kind, price_cents, currency from review.shop_offer(${photo}::uuid)`),
      ];
    },
    async startOrder(photo, product, qty) {
      const r =
        await sql`select order_id, total_cents, currency, title, kind from review.start_order(${photo}::uuid, ${product}, ${qty}::int)`;
      return r.length === 0 ? null : r[0];
    },
    async orderSession(order, session) {
      await sql`select review.order_session(${order}::uuid, ${session})`;
    },
    async orderPaid(session, amountCents, email, shipTo) {
      const r = await sql`select order_id, newly_paid from review.order_paid(
        ${session}, ${amountCents}::int, ${email}, ${shipTo === null ? null : sql.json(shipTo)})`;
      return r.length === 0 ? null : r[0];
    },
    async ordersToPrint() {
      return [
        ...(await sql`select order_id, line_id, photo_id, web_path, large_path, partner_sku, qty, ship_to from review.orders_to_print()`),
      ] as any;
    },
    async linePrinted(line, partnerRef) {
      await sql`select review.line_printed(${line}::uuid, ${partnerRef})`;
    },
    async orderDownload(session) {
      const r = await sql`select path, filename from review.order_download(${session})`;
      return r.length === 0 ? null : r[0];
    },
  };
}
