import { describe, expect, it } from "vitest";

import { planSync, sync, type DiscoveryRun } from "./discovery-sync.ts";

const lanes = {
  keith: { token: "token-k", workspaceId: "ws-k" },
  michelle: { token: "token-m", workspaceId: "ws-m" },
};
const run: DiscoveryRun = {
  source: "synthetic",
  lanes: {
    keith: [{ external_source_id: "k1" }],
    michelle: [{ external_source_id: "m1" }],
  },
};

describe("delivering a discovery run", () => {
  it("sends each lane with its own credential and workspace", () => {
    const plan = planSync(run, lanes);
    expect(
      plan.map((p) => [p.token, (JSON.parse(p.body) as { records: unknown }).records]),
    ).toEqual([
      ["token-k", [{ external_source_id: "k1", workspace_id: "ws-k" }]],
      ["token-m", [{ external_source_id: "m1", workspace_id: "ws-m" }]],
    ]);
  });

  it("gives the same run the same key, so a repeat is a replay", () => {
    expect(planSync(run, lanes)[0]!.key).toBe(planSync(run, lanes)[0]!.key);
  });

  it("stops everything on a crossed, unnamed or shared lane", () => {
    const bad = (more: object) => ({
      source: "s",
      lanes: { keith: [{ external_source_id: "k", ...more }] },
    });
    expect(() => planSync(bad({ workspace_id: "ws-m" }), lanes)).toThrow("another");
    expect(() =>
      planSync({ source: "s", lanes: { keith: [{ title: "row" }] } }, lanes),
    ).toThrow("external_source_id");
    expect(() => planSync(run, { keith: lanes.keith })).toThrow("No credential");
    expect(() => planSync(run, { ...lanes, michelle: lanes.keith })).toThrow("share");
  });

  it("previews unless told to commit, and never sends over plain http", async () => {
    const headers: Record<string, string>[] = [];
    const send = ((_: string, init: RequestInit) => {
      headers.push(init.headers as Record<string, string>);
      return Promise.resolve(Response.json({}));
    }) as typeof fetch;
    await sync("https://prc.example", run, lanes, false, send);
    await sync("https://prc.example", run, lanes, true, send);
    expect(headers.map((h) => h["x-dry-run"])).toEqual([
      "1",
      "1",
      undefined,
      undefined,
    ]);
    await expect(sync("http://prc.example", run, lanes, true, send)).rejects.toThrow(
      "https",
    );
  });
});
