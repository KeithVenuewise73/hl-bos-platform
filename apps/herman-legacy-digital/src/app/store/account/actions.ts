"use server";

import { redirect, notFound } from "next/navigation";
import { checkoutService, testCustomerId } from "@/lib/store/server";

export async function cancelTestSubscription(form: FormData): Promise<void> {
  const service = checkoutService();
  const customer = await testCustomerId();
  const id = form.get("subscription");
  if (!service || !customer || typeof id !== "string") notFound();
  const canceled = await service.cancel(customer, id);
  redirect(`/store/account?done=${canceled ? "canceled" : "nothing"}`);
}
