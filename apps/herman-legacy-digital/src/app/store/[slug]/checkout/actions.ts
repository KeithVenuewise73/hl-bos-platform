"use server";

import { redirect, notFound } from "next/navigation";
import { buildStorefront } from "@hl-bos/catalog";
import { checkoutService, ensureTestCustomerId } from "@/lib/store/server";

export async function testPurchase(form: FormData): Promise<void> {
  const service = checkoutService();
  const slug = form.get("slug");
  const planId = form.get("plan");
  const product = buildStorefront().find((p) => p.slug === slug);
  if (!service || !product || typeof planId !== "string") notFound();

  const result = await service.subscribe(await ensureTestCustomerId(), product, planId);
  redirect(
    result.ok
      ? "/store/account?done=subscribed"
      : `/store/${product.slug}/checkout?error=${result.reason}`,
  );
}
