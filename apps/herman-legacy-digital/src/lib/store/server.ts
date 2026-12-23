import "server-only";
import { cookies } from "next/headers";
import {
  MemoryStoreRepository,
  TestPaymentProvider,
  createCheckoutService,
} from "./commerce";
import { readStoreEnv, storeTestModeEnabled } from "./mode";

const CUSTOMER_COOKIE = "hld_test_customer";

// Held on globalThis so pages and server actions share one set of records.
const globals = globalThis as { hldTestStore?: MemoryStoreRepository };

export function storeTestMode(): boolean {
  return storeTestModeEnabled(readStoreEnv());
}

/** The checkout service, or null when test mode is off (no live provider exists). */
export function checkoutService() {
  if (!storeTestMode()) return null;
  globals.hldTestStore ??= new MemoryStoreRepository();
  return createCheckoutService({
    repository: globals.hldTestStore,
    provider: new TestPaymentProvider(readStoreEnv()),
    env: readStoreEnv,
  });
}

/** An anonymous test customer: a random id in a cookie. Not a sign-in. */
export async function testCustomerId(): Promise<string | null> {
  return (await cookies()).get(CUSTOMER_COOKIE)?.value ?? null;
}

/** Server actions only: creates the cookie when there is none. */
export async function ensureTestCustomerId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(CUSTOMER_COOKIE)?.value;
  if (existing) return existing;
  const id = `test-customer-${crypto.randomUUID()}`;
  jar.set(CUSTOMER_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/store" });
  return id;
}
