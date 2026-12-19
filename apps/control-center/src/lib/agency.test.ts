import { EMAIL_OUTREACH_ITEMS, MemoryRepository } from "@hl-bos/agency-os";
import { describe, expect, it } from "vitest";

import { actions, importCsv, prepared } from "./agency.ts";

const CSV =
  "Company,State,Email,Industry,Trucks\nTest Freight LLC,NY,a@testfreight.example,Trucking,40\n";

describe("console wrappers over the Agency OS engine", () => {
  it("a check-only import reports the result and saves nothing", async () => {
    const repo = new MemoryRepository();
    const r = await importCsv(repo, CSV, "disposable_test", true);
    expect(r).toMatchObject({ ok: true });
    expect(r.message).toMatch(/Check only, nothing saved. 1 new company/);
    expect((await repo.load()).companies).toHaveLength(0);
  });

  it("a real import saves, scores, and a failure leaves the file untouched", async () => {
    const repo = new MemoryRepository();
    expect((await importCsv(repo, CSV, "disposable_test", false)).ok).toBe(true);
    const s = await repo.load();
    expect(s.companies).toHaveLength(1);
    expect(s.scores).toHaveLength(1);
    const bad = await importCsv(repo, "foo,bar\n1,2\n", "x", false);
    expect(bad.ok).toBe(false);
    expect(bad.message).toMatch(/No name column/);
    expect((await repo.load()).companies).toHaveLength(1);
  });

  it("walks the whole hand-send path and returns plain-English reasons when a guard stops it", async () => {
    const repo = new MemoryRepository();
    await importCsv(repo, CSV, "disposable_test", false);
    const s0 = await repo.load();
    const co = s0.companies[0]!.id;
    const ct = s0.contacts[0]!.id;
    const d = await actions.draft(repo, co, ct);
    expect(d.ok).toBe(true);
    const id = (await repo.load()).drafts[0]!.id;
    expect((await prepared(repo, id)) as object).toHaveProperty("error");
    expect((await actions.decide(repo, id, true)).ok).toBe(true);
    // No legal reviewer exists, so preparing is refused for that reason first, in plain words.
    expect(await prepared(repo, id)).toHaveProperty(
      "error",
      expect.stringMatching(/legal reviewer/),
    );
    // Test fixture standing in for a reviewer having cleared the emailing items.
    const cleared = await repo.load();
    cleared.settings = { legalCleared: EMAIL_OUTREACH_ITEMS };
    await repo.save(cleared);
    expect(await prepared(repo, id)).toHaveProperty(
      "error",
      expect.stringMatching(/postal address/),
    );
    await actions.settings(repo, {
      senderName: "K",
      senderTitle: "T",
      postalAddress: "1 Test Way",
    });
    expect((await repo.load()).settings?.legalCleared).toEqual(EMAIL_OUTREACH_ITEMS); // saving sender details keeps clearances
    const out = await prepared(repo, id);
    expect(out).toHaveProperty("body", expect.stringContaining("1 Test Way"));
    expect((await actions.sent(repo, id, 5, "")).ok).toBe(true);
    const dup = await actions.draft(repo, co, ct);
    expect(dup).toEqual({
      ok: false,
      message: "This contact already has a message in the last 30 days.",
    });
    await actions.unsubscribe(repo, "a@testfreight.example", "asked");
    expect((await repo.load()).suppressions).toHaveLength(1);
  });
});
