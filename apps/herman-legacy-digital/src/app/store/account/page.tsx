import Link from "next/link";
import { formatMonthly } from "@hl-bos/catalog";
import { Page, Hero, Section, Card, colors } from "@/components/ui";
import { TestBanner, buttonStyle } from "@/components/store";
import { checkoutService, testCustomerId } from "@/lib/store/server";
import { cancelTestSubscription } from "./actions";

export const dynamic = "force-dynamic";

const DONE: Record<string, string> = {
  subscribed: "Test subscription started.",
  canceled: "Test subscription canceled.",
  nothing: "There was nothing to cancel.",
};

const day = (iso: string) => iso.slice(0, 10);

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string | string[] }>;
}) {
  const { done } = await searchParams;
  const service = checkoutService();

  if (!service) {
    return (
      <Page>
        <Hero
          title="Your purchases"
          lede="Purchases are not yet available in this store, so there is nothing to show."
        />
        <Link href="/store">Back to the store</Link>
      </Page>
    );
  }

  const customer = await testCustomerId();
  const account = customer
    ? await service.account(customer)
    : { subscriptions: [], history: [] };
  const message = typeof done === "string" ? DONE[done] : undefined;

  return (
    <Page>
      <p>
        <Link href="/store">Back to the store</Link>
      </p>
      <Hero title="Your TEST purchases" lede="For this browser only." />
      <TestBanner>
        Every record below is a test. They are lost when the server stops.
      </TestBanner>
      {message ? <p role="status">{message}</p> : null}

      <Section heading="Subscriptions">
        {account.subscriptions.length === 0 ? (
          <p style={{ color: colors.MUTED }}>No test subscriptions in this browser.</p>
        ) : (
          account.subscriptions.map((s) => (
            <Card key={s.id} title={`[TEST] ${s.productName}: ${s.planName}`}>
              <p>
                {formatMonthly(s.monthlyPriceCents)} · Status:{" "}
                <strong>{s.status}</strong>
                {s.status === "trialing" && s.trialEndsAt
                  ? ` · Trial ends ${day(s.trialEndsAt)}`
                  : ""}
                {s.canceledAt ? ` · Canceled ${day(s.canceledAt)}` : ""}
              </p>
              {s.status === "trialing" || s.status === "active" ? (
                <form action={cancelTestSubscription}>
                  <input type="hidden" name="subscription" value={s.id} />
                  <button type="submit" style={buttonStyle}>
                    Cancel TEST subscription
                  </button>
                </form>
              ) : null}
            </Card>
          ))
        )}
      </Section>

      <Section heading="Purchase history">
        {account.history.length === 0 ? (
          <p style={{ color: colors.MUTED }}>No history yet.</p>
        ) : (
          <ul>
            {account.history.map((h, i) => (
              <li key={i}>
                [TEST] {day(h.at)}: {h.type.replace("_", " ")}, {h.productName} (
                {h.planName}, {formatMonthly(h.monthlyPriceCents)})
              </li>
            ))}
          </ul>
        )}
      </Section>
    </Page>
  );
}
