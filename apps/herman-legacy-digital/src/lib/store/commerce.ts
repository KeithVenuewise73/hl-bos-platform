/**
 * Checkout and subscriptions — the domain, with the payment provider and the
 * repository injected. ONLY a test provider and an in-memory repository exist,
 * so every record is a test record and nothing can take money.
 */

import type { Plan } from "@hl-bos/catalog";
import { storeTestModeEnabled, type StoreEnv } from "./mode";

export type SubscriptionStatus = "pending" | "trialing" | "active" | "canceled";

export interface Subscription {
  id: string;
  mode: "test";
  customerId: string;
  assetId: string;
  productName: string;
  planId: string;
  planName: string;
  monthlyPriceCents: number;
  status: SubscriptionStatus;
  providerRef: string | null;
  createdAt: string;
  trialEndsAt: string | null;
  canceledAt: string | null;
}

export interface PurchaseEvent {
  mode: "test";
  customerId: string;
  subscriptionId: string;
  type: "subscribed" | "canceled" | "payment_failed";
  productName: string;
  planName: string;
  monthlyPriceCents: number;
  at: string;
}

export interface PaymentProvider {
  readonly mode: "test";
  startSubscription(input: {
    subscriptionId: string;
    monthlyPriceCents: number;
    trialDays: number;
  }): Promise<{ ok: true; reference: string } | { ok: false }>;
  cancelSubscription(reference: string): Promise<void>;
}

export type ReserveRefusal = "duplicate" | "sold_out";

export interface StoreRepository {
  /**
   * MUST be atomic: refuse a second live subscription for the same customer and
   * product, refuse a plan at its limit, otherwise insert the pending record.
   * A database implementation needs a transaction or constraint here.
   */
  reserve(
    sub: Subscription,
    memberLimit: number | null,
  ): Promise<ReserveRefusal | null>;
  /** Undo a reservation whose payment did not complete. */
  release(subscriptionId: string): Promise<void>;
  activate(
    subscriptionId: string,
    patch: Pick<Subscription, "status" | "providerRef" | "trialEndsAt">,
  ): Promise<void>;
  /** MUST be atomic: false when it was already canceled. */
  markCanceled(subscriptionId: string, at: string): Promise<boolean>;
  find(subscriptionId: string): Promise<Subscription | null>;
  subscriptionsFor(customerId: string): Promise<Subscription[]>;
  membershipsIssued(assetId: string, planId: string): Promise<number>;
  record(event: PurchaseEvent): Promise<void>;
  historyFor(customerId: string): Promise<PurchaseEvent[]>;
}

/**
 * In-memory: records last until the server process stops.
 *
 * A canceled membership still counts against a plan's limit. The founder offer
 * is "100 founder memberships", so a freed place is not sold again.
 */
export class MemoryStoreRepository implements StoreRepository {
  private readonly subs = new Map<string, Subscription>();
  private readonly events: PurchaseEvent[] = [];

  private issued(assetId: string, planId: string): number {
    let n = 0;
    for (const s of this.subs.values()) {
      if (s.assetId === assetId && s.planId === planId) n++;
    }
    return n;
  }

  // Check and insert with no await between them: atomic on one JS thread.
  reserve(sub: Subscription, memberLimit: number | null) {
    for (const s of this.subs.values()) {
      if (
        s.customerId === sub.customerId &&
        s.assetId === sub.assetId &&
        s.status !== "canceled"
      ) {
        return Promise.resolve("duplicate" as const);
      }
    }
    if (memberLimit !== null && this.issued(sub.assetId, sub.planId) >= memberLimit) {
      return Promise.resolve("sold_out" as const);
    }
    this.subs.set(sub.id, { ...sub });
    return Promise.resolve(null);
  }

  release(id: string) {
    this.subs.delete(id);
    return Promise.resolve();
  }

  activate(
    id: string,
    patch: Pick<Subscription, "status" | "providerRef" | "trialEndsAt">,
  ) {
    const s = this.subs.get(id);
    if (s) this.subs.set(id, { ...s, ...patch });
    return Promise.resolve();
  }

  markCanceled(id: string, at: string) {
    const s = this.subs.get(id);
    if (!s || s.status === "canceled") return Promise.resolve(false);
    this.subs.set(id, { ...s, status: "canceled", canceledAt: at });
    return Promise.resolve(true);
  }

  find(id: string) {
    const s = this.subs.get(id);
    return Promise.resolve(s ? { ...s } : null);
  }

  subscriptionsFor(customerId: string) {
    return Promise.resolve(
      [...this.subs.values()].filter((s) => s.customerId === customerId),
    );
  }

  membershipsIssued(assetId: string, planId: string) {
    return Promise.resolve(this.issued(assetId, planId));
  }

  record(event: PurchaseEvent) {
    this.events.push({ ...event });
    return Promise.resolve();
  }

  historyFor(customerId: string) {
    return Promise.resolve(this.events.filter((e) => e.customerId === customerId));
  }
}

/** Approves every request and takes no money. Refuses to exist outside test mode. */
export class TestPaymentProvider implements PaymentProvider {
  readonly mode = "test" as const;

  constructor(env: StoreEnv) {
    assertTestMode(env);
  }

  startSubscription(input: { subscriptionId: string }) {
    return Promise.resolve({
      ok: true as const,
      reference: `test_${input.subscriptionId}`,
    });
  }

  cancelSubscription() {
    return Promise.resolve();
  }
}

export class TestModeRequiredError extends Error {
  constructor() {
    super("Checkout is not available: there is no live payment provider.");
    this.name = "TestModeRequiredError";
  }
}

function assertTestMode(env: StoreEnv): void {
  if (!storeTestModeEnabled(env)) throw new TestModeRequiredError();
}

export interface CheckoutProduct {
  assetId: string;
  name: string;
  plans: Plan[];
  trialDays: number;
}

export type SubscribeResult =
  | { ok: true; subscription: Subscription }
  | { ok: false; reason: ReserveRefusal | "unknown_plan" | "payment_failed" };

export function createCheckoutService(deps: {
  repository: StoreRepository;
  provider: PaymentProvider;
  env: () => StoreEnv;
  now?: () => Date;
  newId?: () => string;
}) {
  const { repository, provider } = deps;
  const now = deps.now ?? (() => new Date());
  const newId = deps.newId ?? (() => crypto.randomUUID());

  const event = (s: Subscription, type: PurchaseEvent["type"]): PurchaseEvent => ({
    mode: "test",
    customerId: s.customerId,
    subscriptionId: s.id,
    type,
    productName: s.productName,
    planName: s.planName,
    monthlyPriceCents: s.monthlyPriceCents,
    at: now().toISOString(),
  });

  return {
    async subscribe(
      customerId: string,
      product: CheckoutProduct,
      planId: string,
    ): Promise<SubscribeResult> {
      assertTestMode(deps.env());
      const plan = product.plans.find((p) => p.id === planId);
      if (!plan) return { ok: false, reason: "unknown_plan" };

      const sub: Subscription = {
        id: newId(),
        mode: "test",
        customerId,
        assetId: product.assetId,
        productName: product.name,
        planId: plan.id,
        planName: plan.name,
        monthlyPriceCents: plan.monthlyPriceCents,
        status: "pending",
        providerRef: null,
        createdAt: now().toISOString(),
        trialEndsAt: null,
        canceledAt: null,
      };
      const refusal = await repository.reserve(sub, plan.memberLimit);
      if (refusal) return { ok: false, reason: refusal };

      let started: Awaited<ReturnType<PaymentProvider["startSubscription"]>>;
      try {
        started = await provider.startSubscription({
          subscriptionId: sub.id,
          monthlyPriceCents: plan.monthlyPriceCents,
          trialDays: product.trialDays,
        });
      } catch {
        started = { ok: false };
      }
      if (!started.ok) {
        await repository.release(sub.id);
        await repository.record(event(sub, "payment_failed"));
        return { ok: false, reason: "payment_failed" };
      }

      const done: Subscription = {
        ...sub,
        status: product.trialDays > 0 ? "trialing" : "active",
        providerRef: started.reference,
        trialEndsAt:
          product.trialDays > 0
            ? new Date(now().getTime() + product.trialDays * 86_400_000).toISOString()
            : null,
      };
      await repository.activate(sub.id, done);
      await repository.record(event(done, "subscribed"));
      return { ok: true, subscription: done };
    },

    /** Only the owner may cancel. Returns false when there is nothing to cancel. */
    async cancel(customerId: string, subscriptionId: string): Promise<boolean> {
      assertTestMode(deps.env());
      const s = await repository.find(subscriptionId);
      if (!s || s.customerId !== customerId) return false;
      if (s.status === "canceled" || !s.providerRef) return false;
      await provider.cancelSubscription(s.providerRef);
      if (!(await repository.markCanceled(s.id, now().toISOString()))) return false;
      await repository.record(event(s, "canceled"));
      return true;
    },

    async account(customerId: string) {
      assertTestMode(deps.env());
      return {
        subscriptions: await repository.subscriptionsFor(customerId),
        history: await repository.historyFor(customerId),
      };
    },

    async placesLeft(assetId: string, plan: Plan): Promise<number | null> {
      assertTestMode(deps.env());
      if (plan.memberLimit === null) return null;
      const issued = await repository.membershipsIssued(assetId, plan.id);
      return Math.max(0, plan.memberLimit - issued);
    },
  };
}
