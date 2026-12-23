import Link from "next/link";
import { notFound } from "next/navigation";
import { buildStorefront, formatMonthly } from "@hl-bos/catalog";
import { Page, Hero } from "@/components/ui";
import { TestBanner, buttonStyle } from "@/components/store";
import { checkoutService } from "@/lib/store/server";
import { testPurchase } from "./actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  duplicate: "You already have an active subscription to this product.",
  sold_out: "All founder memberships have been taken. Choose another plan.",
  payment_failed: "The test payment did not complete. Nothing was recorded as bought.",
  unknown_plan: "That plan does not exist.",
};

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const { slug } = await params;
  const { error } = await searchParams;
  const service = checkoutService();
  const product = buildStorefront().find((p) => p.slug === slug);
  // Outside test mode there is no checkout at all.
  if (!service || !product || product.plans.length === 0) notFound();

  const plans = await Promise.all(
    product.plans.map(async (plan) => ({
      plan,
      left: await service.placesLeft(product.assetId, plan),
    })),
  );
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  const firstOpen = plans.find((p) => p.left !== 0)?.plan.id;

  return (
    <Page>
      <p>
        <Link href={`/store/${product.slug}`}>Back to {product.name}</Link>
      </p>
      <Hero
        title={`TEST checkout: ${product.name}`}
        lede="A rehearsal of the purchase."
      />
      <TestBanner>No card is asked for and no money moves.</TestBanner>
      {message ? (
        <p role="alert" style={{ color: "#b42318" }}>
          {message}
        </p>
      ) : null}
      <form action={testPurchase}>
        <input type="hidden" name="slug" value={product.slug} />
        <fieldset style={{ border: 0, padding: 0, margin: "0 0 14px" }}>
          <legend>Choose a plan</legend>
          {plans.map(({ plan, left }) => (
            <label key={plan.id} style={{ display: "block", margin: "10px 0" }}>
              <input
                type="radio"
                name="plan"
                value={plan.id}
                required
                defaultChecked={plan.id === firstOpen}
                disabled={left === 0}
              />{" "}
              {plan.name}: {formatMonthly(plan.monthlyPriceCents)}
              {left !== null
                ? ` (${left} of ${plan.memberLimit} test places left)`
                : ""}
            </label>
          ))}
        </fieldset>
        <p>
          {product.trialDays > 0 ? `${product.trialDays}-day free trial. ` : ""}$0.00 is
          charged today.
        </p>
        <button type="submit" style={buttonStyle}>
          Start TEST subscription
        </button>
      </form>
    </Page>
  );
}
