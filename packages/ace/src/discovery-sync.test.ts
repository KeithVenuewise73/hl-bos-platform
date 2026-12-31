import { describe, expect, it } from "vitest";

import { planSync, readRun, sync, type DiscoveryRun } from "./discovery-sync.ts";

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

  const site = "https://prc.example";
  const reply = (make: () => Response) => {
    const calls: { url: string; headers: Record<string, string> }[] = [];
    const send = ((url: string, init: RequestInit) => {
      calls.push({ url, headers: init.headers as Record<string, string> });
      return Promise.resolve(make());
    }) as typeof fetch;
    return { calls, send };
  };

  it("previews unless told to commit", async () => {
    const { calls, send } = reply(() => Response.json({}));
    await sync(site, site, run, lanes, false, send);
    await sync(site, site, run, lanes, true, send);
    expect(calls.map((c) => c.headers["x-dry-run"])).toEqual([
      "1",
      "1",
      undefined,
      undefined,
    ]);
  });

  it("sends nothing anywhere but the allowed origin", async () => {
    const { calls, send } = reply(() => Response.json({}));
    for (const [url, allowed] of [
      ["https://evil.example", site],
      ["https://prc.example.evil.example", site],
      ["https://prc.example:8443", site],
      ["http://prc.example", "http://prc.example"],
      ["https://user:pw@prc.example", site],
      ["https://prc.example/elsewhere", site],
      [site, ""],
      [site, "*"],
      ["not a url", site],
    ])
      await expect(sync(url!, allowed!, run, lanes, true, send)).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("stops everything on a malformed run or lane", async () => {
    const { calls, send } = reply(() => Response.json({}));
    const badRuns: unknown[] = [
      { source: "s" },
      { source: "s", lanes: [] },
      { source: "s", lanes: { keith: {} } },
      { source: "s", lanes: { keith: ["a row"] } },
      { source: "s", lanes: { keith: [{ external_source_id: 7 }] } },
      { source: "s", lanes: { constructor: [{ external_source_id: "x" }] } },
    ];
    for (const bad of badRuns)
      await expect(
        sync(site, site, bad as DiscoveryRun, lanes, true, send),
      ).rejects.toThrow(Error);
    for (const michelle of [
      { token: "", workspaceId: "ws-m" },
      { token: "token-m", workspaceId: "" },
      { token: "token m", workspaceId: "ws-m" },
    ])
      await expect(
        sync(site, site, run, { ...lanes, michelle }, true, send),
      ).rejects.toThrow("needs a token");
    expect(calls).toEqual([]);
  });

  it("reports counts and codes, never what the server echoes back", async () => {
    const echo = reply(() =>
      Response.json(
        {
          error: "invalid_request",
          details: ["Pat Person pat@example.test"],
          report: [{ errors: ["Pat Person"] }],
          counts: { accepted: 1, rejected: 2, note: "Pat Person" },
        },
        { status: 400 },
      ),
    );
    const out = await sync(site, site, run, lanes, true, echo.send);
    expect(out[0]).toEqual({
      lane: "keith",
      status: 400,
      counts: { accepted: 1, rejected: 2 },
      error: "invalid_request",
    });
    const page = reply(() => new Response("<p>Pat Person</p>", { status: 502 }));
    const failed = await sync(site, site, run, lanes, true, page.send);
    expect(JSON.stringify(failed)).not.toContain("Pat");
    expect(failed[0]!.error).toBe("unreadable_reply");
  });
});

describe("the daily task's import request", () => {
  const request = {
    batch: { source: "prc_daily_discovery" },
    records: [{ external_source_id: "k1" }],
  };

  it("becomes Keith's lane only, and needs no workspace id", () => {
    const run = readRun(request);
    expect(Object.keys(run.lanes)).toEqual(["keith"]);
    const [sent] = planSync(run, { keith: { token: "token-k" } });
    expect((JSON.parse(sent!.body) as { records: unknown }).records).toEqual(
      request.records,
    );
    expect(planSync(run, { keith: { token: "token-k" } })[0]!.key).toBe(sent!.key);
  });

  it("refuses another source, extra keys, no records, or a workspace it cannot check", () => {
    expect(() => readRun({ ...request, batch: { source: "other" } })).toThrow("source");
    expect(() => readRun({ ...request, lanes: {} })).toThrow("only batch");
    expect(() => readRun({ ...request, records: [] })).toThrow("non-empty");
    expect(() => readRun([])).toThrow("one JSON object");
    const claimed = readRun({
      ...request,
      records: [{ external_source_id: "k1", workspace_id: "ws-x" }],
    });
    expect(() => planSync(claimed, { keith: { token: "token-k" } })).toThrow("another");
  });

  it("still requires workspace ids when two lanes are configured", () => {
    expect(() =>
      planSync(run, { keith: { token: "a" }, michelle: { token: "b" } }),
    ).toThrow("workspace id");
  });
});
