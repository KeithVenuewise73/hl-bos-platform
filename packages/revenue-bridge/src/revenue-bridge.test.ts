import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  NOW,
  WEAK_CONTRACTOR_HTML,
  fakeEgress,
} from "../../presence-scanner/src/test-helpers.ts";
import {
  NotEligibleError,
  assessBatch,
  buildDemo,
  proposalDraft,
  readExport,
  summarize,
  type Assessment,
} from "./index.ts";
import { writeVersion } from "./store.ts";

// Invented businesses only.
const CSV = `id,name,vertical,website,phone,town
p1,Smith Roofing,contractor,smithroofing.example,716-555-0101,West Seneca
p2,Smith Roofing LLC,contractor,https://www.smithroofing.example,,
p3,Blank Plumbing,contractor,,716-555-0103,
p4,Mystery Co,,,716-555-0104,
p5,No Site Electric,contractor,none,716-555-0105,
,No Id,contractor,,,`;

const sites = { "smithroofing.example": { body: WEAK_CONTRACTOR_HTML } };

function run(previous: Assessment[] = [], limit = 10, egress = fakeEgress(sites)) {
  const saves: number[] = [];
  return {
    egress,
    saves,
    done: assessBatch(readExport(CSV).records, previous, {
      egress,
      now: () => NOW,
      actor: "test",
      limit,
      save: (all) => {
        saves.push(all.length);
        return Promise.resolve();
      },
    }),
  };
}
const byId = (all: Assessment[], id: string) => all.find((a) => a.prospectId === id)!;
const demoDeps = {
  now: () => NOW,
  newId: () => "draft-1",
  actor: "test",
  previous: undefined,
};

describe("revenue bridge", () => {
  it("rejects rows without an ID or with a repeated one", () => {
    expect(readExport(CSV).rejected).toEqual([{ row: 6, reason: "no prospect ID" }]);
    expect(
      readExport('[{"id":"a","name":"A"},{"id":"a","name":"B"}]').rejected,
    ).toHaveLength(1);
  });

  it("keeps the Revenue Center ID, flags duplicates and keeps unknowns unknown", async () => {
    const { done, saves } = run();
    const { assessments } = await done;
    expect(byId(assessments, "p1").prospect?.id).toBe("p1");
    expect(byId(assessments, "p2")).toMatchObject({
      status: "duplicate",
      duplicateOf: "p1",
    });
    expect(byId(assessments, "p3").prospect?.websiteStatus).toBe("not_checked");
    expect(byId(assessments, "p3").websiteOpportunity).toBe(false);
    expect(byId(assessments, "p4").status).toBe("not_assessed");
    expect(byId(assessments, "p5").websiteOpportunity).toBe(true);
    expect(saves).toHaveLength(5);
    expect(summarize(assessments, readExport(CSV).records)).toMatchObject({
      assessed: 3,
      duplicates: 1,
      notAssessed: 1,
      failed: 0,
    });
  });

  it("stops at the limit and resumes without fetching a site again", async () => {
    const first = run([], 1);
    const a = await first.done;
    expect(a.remaining).toBe(2);
    const second = run(a.assessments);
    expect((await second.done).remaining).toBe(0);
    expect(second.egress.fetched).toEqual([]);
  });

  it("respects robots.txt", async () => {
    const egress = fakeEgress({
      "smithroofing.example": {
        body: WEAK_CONTRACTOR_HTML,
        robots: "User-agent: *\nDisallow: /",
      },
    });
    const { assessments } = await run([], 10, egress).done;
    expect(byId(assessments, "p1").prospect?.websiteStatus).toBe("blocked");
    expect(egress.fetched).toEqual([]);
  });

  it("builds a private demo linked to the prospect and an unsent draft", async () => {
    const { assessments } = await run().done;
    const a = byId(assessments, "p5");
    const { draft, html } = await buildDemo(a, demoDeps);
    expect(draft.prospectId).toBe("p5");
    expect(draft.status).toBe("draft");
    expect(html).toContain("noindex");
    expect(html).not.toContain("Town unknown");
    const text = proposalDraft(a, true, { build: 111, hosting: 22, managed: 33 });
    expect(proposalDraft(a, true)).toContain("none are suggested");
    expect(text).toContain("DRAFT, NOT SENT");
    expect(text.split("## Internal notes")[0]).not.toContain("$111");
    expect(text.split("## Internal notes")[0]).not.toContain("imported list");
  });

  it("refuses a demo where the evidence shows no website need", async () => {
    const { assessments } = await run().done;
    await expect(buildDemo(byId(assessments, "p3"), demoDeps)).rejects.toThrow(
      NotEligibleError,
    );
    await expect(buildDemo(byId(assessments, "p2"), demoDeps)).rejects.toThrow(
      NotEligibleError,
    );
  });

  it("ranks only current records, and keeps replaced results as history", async () => {
    const records = readExport(CSV).records;
    const { assessments } = await run().done;
    const ranked = (rs: typeof records, refreshBefore?: Date) =>
      summarize(assessments, rs, refreshBefore ? { refreshBefore } : {});
    expect(ranked(records).topWebsiteOpportunities.length).toBeGreaterThan(0);

    const withoutP5 = records.filter((r) => r.id !== "p5" && r.id !== "p1");
    expect(ranked(withoutP5).topWebsiteOpportunities.map((t) => t.prospectId)).toEqual(
      [],
    );
    const changed = records.map((r) => ({ ...r, town: "Lancaster" }));
    expect(ranked(changed)).toMatchObject({ pending: 5, topWebsiteOpportunities: [] });
    const later = new Date(NOW.getTime() + 1000);
    expect(ranked(records, later).topWebsiteOpportunities).toEqual([]);

    const again = await assessBatch(changed, assessments, {
      egress: fakeEgress(sites),
      now: () => later,
      actor: "test",
      limit: 1,
      save: () => Promise.resolve(),
    });
    expect(again.history.map((a) => a.prospectId)).toEqual(["p1"]);
    expect(summarize(again.assessments, changed).pending).toBe(2);
  });

  it("resumes a limited refresh instead of repeating the same records", async () => {
    const records = readExport(CSV).records;
    const first = await run().done;
    const later = new Date(NOW.getTime() + 1000);
    const refresh = (previous: Assessment[]) =>
      assessBatch(records, previous, {
        egress: fakeEgress(sites),
        now: () => later,
        actor: "test",
        limit: 2,
        refreshBefore: later,
        save: () => Promise.resolve(),
      });
    const a = await refresh(first.assessments);
    expect(a.remaining).toBe(1);
    expect((await refresh(a.assessments)).remaining).toBe(0);
  });

  it("refuses invalid limits and dates before any fetch or save", async () => {
    const records = readExport(CSV).records;
    for (const bad of [
      { limit: Number.NaN },
      { limit: Number.POSITIVE_INFINITY },
      { limit: 1.5 },
      { limit: 0 },
      { limit: -1 },
      { limit: 201 },
      { delayMs: Number.NaN },
      { refreshBefore: new Date("oops") },
    ]) {
      const egress = fakeEgress(sites);
      let saves = 0;
      await expect(
        assessBatch(records, [], {
          egress,
          now: () => NOW,
          actor: "test",
          save: () => {
            saves++;
            return Promise.resolve();
          },
          ...bad,
        }),
      ).rejects.toThrow(RangeError);
      expect([egress.fetched, saves]).toEqual([[], 0]);
    }
    const a = byId((await run().done).assessments, "p5");
    expect(() =>
      proposalDraft(a, true, { build: Number.NaN, hosting: 1, managed: 1 }),
    ).toThrow(RangeError);
    expect(() => summarize([], records, { top: Number.NaN })).toThrow(RangeError);
  });

  it("archives the whole last success across failures, retries and restarts", async () => {
    const records = readExport(CSV).records.filter((r) => r.id === "p1");
    let disk = { all: "[]", history: "[]" };
    const at = (n: number) => new Date(NOW.getTime() + n * 1000);
    // Every step starts from what was written, as a restarted process would.
    const step = async (n: number, town: string | undefined, online: boolean) => {
      await assessBatch(
        records.map((r) => ({ ...r, town: town ?? r.town })),
        JSON.parse(disk.all) as Assessment[],
        {
          egress: { ...fakeEgress(sites), online: () => Promise.resolve(online) },
          now: () => at(n),
          actor: "test",
          refreshBefore: at(n),
          history: JSON.parse(disk.history) as Assessment[],
          save: (all, history) => {
            disk = { all: JSON.stringify(all), history: JSON.stringify(history) };
            return Promise.resolve();
          },
        },
      );
      return {
        current: (JSON.parse(disk.all) as Assessment[])[0]!,
        history: JSON.parse(disk.history) as Assessment[],
      };
    };

    const first = (await step(0, undefined, true)).current;
    expect(first.deficiencies.length).toBeGreaterThan(0);

    const failed = await step(1, undefined, false);
    expect(failed.current.status).toBe("failed");
    expect(failed.current.prospect).toEqual(first.prospect);
    expect(failed.history).toEqual([first]);

    const again = await step(2, "Lancaster", false);
    expect(again.current.prospect).toEqual(first.prospect);
    expect(again.history).toEqual([first]);

    const retried = await step(3, "Lancaster", true);
    expect(retried.current.status).toBe("assessed");
    expect(retried.history).toEqual([first]);
    expect(retried.history[0]).toMatchObject({
      assessedAt: NOW.toISOString(),
      input: first.input,
      deficiencies: first.deficiencies,
    });

    const changed = await step(4, "Depew", true);
    expect(changed.history).toEqual([first, retried.current]);

    // Stopped after history was written but before the current results were.
    disk.all = JSON.stringify([retried.current]);
    const resumed = await step(5, "Depew", true);
    expect(resumed.history).toEqual([first, retried.current]);
  });

  it("maps a sector only through the supplied table", () => {
    const [mapped, unmapped] = readExport(
      JSON.stringify({
        sectors: { barbershops: "salon_barber" },
        records: [
          { id: "a", name: "A", sector: "barbershops" },
          { id: "b", name: "B", sector: "constructor" },
        ],
      }),
    ).records;
    expect(mapped?.vertical).toBe("salon_barber");
    expect(unmapped?.vertical).toBeUndefined();
  });

  it("writes a demo whole, once, and recovers from a stopped write", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "revenue-"));
    const dir = path.join(root, "p5", "v-1");
    await mkdir(`${dir}.partial`, { recursive: true });
    await writeFile(path.join(`${dir}.partial`, "stale"), "x");
    expect(await writeVersion(dir, { "demo.html": "one" })).toBe(true);
    expect(await writeVersion(dir, { "demo.html": "two" })).toBe(false);
    expect(await readdir(dir)).toEqual(["demo.html"]);
    expect(await readFile(path.join(dir, "demo.html"), "utf8")).toBe("one");
    await rm(root, { recursive: true });
  });
});
