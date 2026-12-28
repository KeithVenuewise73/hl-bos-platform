import { createServer, type Server, type Socket } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadConfig } from "./config.ts";

afterEach(() => vi.unstubAllEnvs());

const bootstrapEnv = (over: Record<string, string> = {}) => {
  const env = {
    PRC_BOOTSTRAP_TOKEN: "t".repeat(32),
    PRC_BOOTSTRAP_EMAIL: "Someone@Example.test",
    PRC_BOOTSTRAP_NAME: "Some One",
    PRC_BOOTSTRAP_PROFILE: "keith",
    ...over,
  };
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
};

describe("bootstrap settings", () => {
  it("accepts a complete set", () => {
    bootstrapEnv();
    expect(loadConfig().bootstrap?.email).toBe("someone@example.test");
  });
  it.each([
    { PRC_BOOTSTRAP_TOKEN: "t".repeat(31) },
    { PRC_BOOTSTRAP_TOKEN: "" },
    { PRC_BOOTSTRAP_EMAIL: "nobody" },
    { PRC_BOOTSTRAP_NAME: " " },
    { PRC_BOOTSTRAP_PROFILE: "admin" },
  ])("is off for %o", (over) => {
    bootstrapEnv(over);
    expect(loadConfig().bootstrap).toBeNull();
  });
});

describe("health ping", () => {
  let server: Server | undefined;
  const sockets: Socket[] = [];
  afterEach(() => {
    sockets.forEach((s) => s.destroy());
    server?.close();
  });
  it("gives up on a database that accepts and never answers", async () => {
    server = createServer((s) => void sockets.push(s));
    await new Promise<void>((r) => server!.listen(0, "127.0.0.1", r));
    const { port } = server.address() as { port: number };
    vi.stubEnv("PRC_DATABASE_URL", `postgres://u:p@127.0.0.1:${port}/db`);
    const { pingDb } = await import("./db.ts");
    await expect(pingDb(200)).rejects.toThrow("database timeout");
  });
});
