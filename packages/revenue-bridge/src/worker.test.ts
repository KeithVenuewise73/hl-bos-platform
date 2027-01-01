import { describe, expect, it } from "vitest";

import { ipBlockedReason } from "../../../supabase/functions/_shared/discovery/url.ts";
import { NOW, WEAK_CONTRACTOR_HTML } from "../../presence-scanner/src/test-helpers.ts";
import { BadRequestError, createWorkerEgress, processRecord } from "./worker.ts";

// Invented businesses only; no request leaves the test.
function fake(pages: Record<string, () => Response>, ip = "203.0.113.10") {
  const fetched: string[] = [];
  const egress = createWorkerEgress({
    resolve: (h) => Promise.resolve([h.startsWith("inside.") ? "10.0.0.5" : ip]),
    maxBytes: 100_000,
    fetch: (url, init) => {
      expect(url.endsWith("/robots.txt") || init.redirect === "manual").toBe(true);
      fetched.push(url);
      return Promise.resolve(pages[url]?.() ?? new Response("", { status: 404 }));
    },
  });
  return { egress, fetched };
}
const html = (body: string) => () =>
  new Response(body, { headers: { "content-type": "text/html" } });
const to = (location: string) => () =>
  new Response(null, { status: 302, headers: { location } });

describe("IPv4 carried inside IPv6", () => {
  it.each([
    ["::ffff:7f00:1", "loopback"],
    ["::ffff:a9fe:a9fe", "link_local"],
    ["0:0:0:0:0:ffff:a00:1", "private"],
    ["64:ff9b::c0a8:101", "private"],
    ["::ffff:808:808", null],
    ["2606:4700:4700::1111", null],
  ])("classifies %s", (ip, reason) => {
    expect(ipBlockedReason(ip)).toBe(reason);
  });
});

describe("worker egress", () => {
  it.each([
    "http://127.0.0.1/",
    "http://[::ffff:127.0.0.1]/",
    "http://[::ffff:169.254.169.254]/",
    "http://8.8.8.8/",
    "http://localhost./",
    "http://inside.example/",
    "http://user:pw@shop.example/",
    "http://shop.example:8080/",
  ])("never requests %s", async (url) => {
    const { egress, fetched } = fake({});
    await expect(egress.fetchPage(url)).rejects.toThrow("ssrf_blocked");
    expect(fetched).toEqual([]);
  });

  it("checks every redirect hop before requesting it", async () => {
    const { egress, fetched } = fake({
      "https://shop.example/": to("http://inside.example/admin"),
    });
    await expect(egress.fetchPage("https://shop.example/")).rejects.toThrow(
      "ssrf_blocked",
    );
    expect(fetched).toEqual(["https://shop.example/"]);
  });

  it("stops reading past the size cap", async () => {
    const { egress } = fake({ "https://shop.example/": html("x".repeat(100_001)) });
    expect(await egress.fetchPage("https://shop.example/")).toMatchObject({
      body: "",
      bytes: 100_001,
    });
  });

  it("processes one record into an assessment, demo and draft", async () => {
    const deps = { now: () => NOW, newId: () => "d1", actor: "test" };
    const out = await processRecord(
      {
        record: {
          id: "r1",
          name: "Smith Roofing",
          website: "none",
          phone: "716-555-0101",
          sector: "trades",
        },
        sectors: { trades: "contractor" },
      },
      { ...deps, egress: fake({}).egress },
    );
    expect(out).toMatchObject({ prospectId: "r1", demoRefused: null });
    expect(out.assessment.scope).toBe("homepage_only");
    expect(out.demo?.html).toContain("noindex");
    expect(out.proposal).toContain("DRAFT, NOT SENT");

    const scanned = await processRecord(
      {
        record: {
          id: "r2",
          name: "Jones Roofing",
          vertical: "contractor",
          website: "https://jones.example/",
        },
      },
      {
        ...deps,
        egress: fake({ "https://jones.example/": html(WEAK_CONTRACTOR_HTML) }).egress,
      },
    );
    expect(scanned.assessment.prospect?.websiteStatus).toBe("ok");

    await expect(
      processRecord(
        { record: { name: "No ID" } },
        { ...deps, egress: fake({}).egress },
      ),
    ).rejects.toThrow(BadRequestError);
  });

  it("reports a lookup outage as not checked, not as a broken site", async () => {
    const egress = createWorkerEgress({
      fetch: () => Promise.resolve(new Response("", { status: 503 })),
    });
    const out = await processRecord(
      {
        record: {
          id: "r3",
          name: "Shop",
          vertical: "contractor",
          website: "https://shop.example/",
        },
      },
      { egress, now: () => NOW, newId: () => "d", actor: "test" },
    );
    expect(out.assessment.status).toBe("failed");
    expect(out.demo).toBeNull();
    expect(out.proposal).toBeNull();
  });
});
