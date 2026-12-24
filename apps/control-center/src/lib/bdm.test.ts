import { emptyState as aceState } from "@hl-bos/ace";
import type { AgencyState } from "@hl-bos/agency-os";
import { describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { mkdtemp } from "node:fs/promises";

import { aceActions } from "./ace";
import { FileAceRepository } from "./ace-store";
import { bdmBrief } from "./bdm";

const empty = (): AgencyState => ({
  companies: [],
  contacts: [],
  drafts: [],
  followUps: [],
  suppressions: [],
  scores: [],
  events: [],
});
const dir = () => mkdtemp(path.join(os.tmpdir(), "bdm-"));

describe("Business Development Manager", () => {
  it("says there is nothing to work from on an empty Agency", () => {
    const b = bdmBrief(empty(), new Date());
    expect(b.hasData).toBe(false);
    expect(b.counts.every(([, n]) => n === 0)).toBe(true);
    expect([b.unclaimed, b.followUps, b.drafts].flat()).toEqual([]);
  });

  it("lists only follow-ups that are due and open", () => {
    const state = empty();
    state.companies.push({
      id: "c1",
      legalName: "Test Co (fixture)",
      identifiers: [],
      facts: [],
      source: "test",
      importedAt: "2026-01-01",
    });
    state.followUps.push(
      { id: "a", companyId: "c1", due: "2026-01-01", note: "call back" },
      { id: "b", companyId: "c1", due: "2099-01-01", note: "later" },
      {
        id: "c",
        companyId: "c1",
        due: "2026-01-01",
        note: "done",
        doneAt: "2026-01-02",
      },
    );
    expect(bdmBrief(state, new Date("2026-06-01")).followUps).toEqual([
      "Test Co (fixture): call back (due 2026-01-01)",
    ]);
  });

  it("starts the daily work once, assigns it, and can be switched off", async () => {
    const repo = new FileAceRepository(await dir());
    expect(aceState().activeEmployees).toHaveLength(10);
    await aceActions.startWork(repo, "HLG-AI-001", "pipeline-plan");
    await aceActions.startWork(repo, "HLG-AI-001", "pipeline-plan");
    const s = await repo.load();
    expect(s.tasks).toHaveLength(1);
    expect(s.tasks[0]?.status).toBe("assigned");
    expect((await aceActions.employee(repo, "HLG-AI-001", false)).ok).toBe(true);
    expect((await repo.load()).activeEmployees).not.toContain("HLG-AI-001");
  });
});
