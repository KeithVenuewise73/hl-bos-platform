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
    expect(summarize(assessments)).toMatchObject({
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
});
