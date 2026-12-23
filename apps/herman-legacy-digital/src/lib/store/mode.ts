/**
 * Store test mode — PURE, fail-closed, like the app's other dev bypasses.
 *
 * Test purchases exist ONLY when not in production (by NODE_ENV or HL_BOS_ENV)
 * AND `HLD_STORE_TEST_MODE` is exactly "1".
 */

export interface StoreEnv {
  nodeEnv: string | undefined;
  hlBosEnv: string | undefined;
  testMode: string | undefined;
}

export function storeTestModeEnabled(env: StoreEnv): boolean {
  if (env.nodeEnv === "production" || env.hlBosEnv === "production") return false;
  return env.testMode === "1";
}

export function readStoreEnv(): StoreEnv {
  return {
    nodeEnv: process.env["NODE_ENV"],
    hlBosEnv: process.env["HL_BOS_ENV"],
    testMode: process.env["HLD_STORE_TEST_MODE"],
  };
}
