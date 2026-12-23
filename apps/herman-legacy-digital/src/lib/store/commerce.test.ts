import { describe, it, expect } from "vitest";
import { buildStorefront } from "@hl-bos/catalog";
import {
  MemoryStoreRepository,
  TestModeRequiredError,
  TestPaymentProvider,
  createCheckoutService,
  type PaymentProvider,
} from "./commerce";
import { storeTestModeEnabled, type StoreEnv } from "./mode";

const DEV: StoreEnv = { nodeEnv: "development", hlBosEnv: undefined, testMode: "1" };
const product = buildStorefront().find((p) => p.slug === "homehuddle")!;

const slow = (): Promise<void> => new Promise((r) => setTimeout(r, Math.random() * 5));

function setup(provider?: PaymentProvider, env: () => StoreEnv = () => DEV) {
  const repository = new MemoryStoreRepository();
  const service = createCheckoutService({
    repository,
    provider: provider ?? new TestPaymentProvider(DEV),
    env,
  });
  return { repository, service };
}

/** A provider that takes a moment, so concurrent purchases really overlap. */
const slowProvider: PaymentProvider = {
  mode: "test",
  async startSubscription({ subscriptionId }) {
    await slow();
    return { ok: true, reference: `test_${subscriptionId}` };
  },
  async cancelSubscription() {
    await slow();
  },
};

describe("test mode fails closed", () => {
  it("is on only outside production with the flag exactly '1'", () => {
    expect(storeTestModeEnabled(DEV)).toBe(true);
    expect(storeTestModeEnabled({ ...DEV, testMode: undefined })).toBe(false);
    expect(storeTestModeEnabled({ ...DEV, testMode: "true" })).toBe(false);
    expect(storeTestModeEnabled({ ...DEV, nodeEnv: "production" })).toBe(false);
    expect(storeTestModeEnabled({ ...DEV, hlBosEnv: "production" })).toBe(false);
  });

  it("refuses to build the provider or to buy, cancel or read in production", async () => {
    const prod = { ...DEV, nodeEnv: "production" };
    expect(() => new TestPaymentProvider(prod)).toThrow(TestModeRequiredError);
    const { service } = setup(slowProvider, () => prod);
    await expect(service.subscribe("c", product, "founder")).rejects.toThrow(
      TestModeRequiredError,
    );
    await expect(service.cancel("c", "s")).rejects.toThrow(TestModeRequiredError);
    await expect(service.account("c")).rejects.toThrow(TestModeRequiredError);
  });
});

describe("subscriptions", () => {
  it("starts a labelled test trial and records it", async () => {
    const { service } = setup();
    const r = await service.subscribe("c1", product, "founder");
    expect(r.ok && r.subscription.status).toBe("trialing");
    const account = await service.account("c1");
    expect(account.subscriptions.map((s) => s.mode)).toEqual(["test"]);
    expect(account.history.map((h) => [h.mode, h.type])).toEqual([
      ["test", "subscribed"],
    ]);
  });

  it("never issues more than 100 founder memberships under concurrency", async () => {
    const { service, repository } = setup(slowProvider);
    const results = await Promise.all(
      Array.from({ length: 250 }, (_, i) =>
        service.subscribe(`c${i}`, product, "founder"),
      ),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(100);
    expect(results.filter((r) => !r.ok && r.reason === "sold_out")).toHaveLength(150);
    expect(await repository.membershipsIssued(product.assetId, "founder")).toBe(100);
    expect((await service.subscribe("late", product, "standard")).ok).toBe(true);
  });

  it("allows one live subscription per customer, even when clicked repeatedly", async () => {
    const { service } = setup(slowProvider);
    const results = await Promise.all([
      ...Array.from({ length: 10 }, () => service.subscribe("c", product, "founder")),
      service.subscribe("c", product, "standard"),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect((await service.account("c")).subscriptions).toHaveLength(1);
  });

  it("cancels once, only for the owner, and keeps the history", async () => {
    const { service } = setup(slowProvider);
    const r = await service.subscribe("c", product, "standard");
    if (!r.ok) throw new Error("expected a subscription");
    expect(await service.cancel("someone-else", r.subscription.id)).toBe(false);
    const both = await Promise.all([
      service.cancel("c", r.subscription.id),
      service.cancel("c", r.subscription.id),
    ]);
    expect(both.filter(Boolean)).toHaveLength(1);
    const account = await service.account("c");
    expect(account.subscriptions[0]?.status).toBe("canceled");
    expect(account.history.map((h) => h.type)).toEqual(["subscribed", "canceled"]);
    expect((await service.subscribe("c", product, "standard")).ok).toBe(true);
  });

  it("does not hand a canceled founder place to someone else", async () => {
    const { service } = setup();
    const r = await service.subscribe("c", product, "founder");
    if (!r.ok) throw new Error("expected a subscription");
    await service.cancel("c", r.subscription.id);
    const founder = product.plans.find((p) => p.id === "founder")!;
    expect(await service.placesLeft(product.assetId, founder)).toBe(99);
  });

  it("releases the place when payment fails or throws", async () => {
    for (const startSubscription of [
      () => Promise.resolve({ ok: false as const }),
      () => Promise.reject(new Error("down")),
    ]) {
      const { service, repository } = setup({ ...slowProvider, startSubscription });
      const r = await service.subscribe("c", product, "founder");
      expect(r).toEqual({ ok: false, reason: "payment_failed" });
      expect(await repository.membershipsIssued(product.assetId, "founder")).toBe(0);
      expect((await service.account("c")).history[0]?.type).toBe("payment_failed");
    }
  });

  it("refuses a plan that does not exist", async () => {
    const { service } = setup();
    expect(await service.subscribe("c", product, "free")).toEqual({
      ok: false,
      reason: "unknown_plan",
    });
  });
});
