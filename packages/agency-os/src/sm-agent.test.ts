import { describe, expect, it } from "vitest";

import {
  AgentRuntime,
  EMAIL_OUTREACH_ITEMS,
  PERMISSION_SETS,
  applyApprovedDraft,
  applyImport,
  claimCompany,
  decideDraft,
  decideTask,
  emptyState,
  enqueueTask,
  markSent,
  parseProspectCsv,
  prepareForSending,
  recordUnsubscribe,
  registerSmKinds,
  runNext,
  type Actor,
  type AgencyState,
  type Ctx,
} from "./index.ts";

let n = 0;
const NOW = new Date("2026-12-19T12:00:00Z");
const ctx = (): Ctx => ({ now: () => NOW, newId: () => `id${++n}`, actor: "test" });
const owner: Actor = {
  id: "keith",
  kind: "person",
  permissions: PERMISSION_SETS.owner,
};
const runner: Actor = {
  id: "runner",
  kind: "person",
  permissions: PERMISSION_SETS.operator,
};
const rt = new AgentRuntime();
registerSmKinds(rt);
const persist = () => Promise.resolve();
const run = (s: AgencyState) =>
  runNext(s, runner, { rt, provider: undefined, io: {}, persist }, ctx());

// Fictional data only.
const CSV = `Company,Website,City,State,Email,Contact,Title,DOT,Industry,Trucks,Notes
Fictional Freight LLC,https://fictionalfreight.example,Testville,NY,pat@fictionalfreight.example,Pat Example,Owner,9000001,Trucking,35,
Second Fictional LLC,https://second.example,Testville,NY,lee@second.example,Lee Example,Owner,9000002,Trucking,20,
`;
function loaded() {
  const s = emptyState();
  applyImport(
    s,
    parseProspectCsv(CSV, "chatgpt_discovery", "2026-12-19").rows,
    "chatgpt_discovery",
    ctx(),
  );
  const co = s.companies[0]!;
  claimCompany(s, co.id, "hscs_consulting", ctx());
  const ct = s.contacts.find((c) => c.companyId === co.id)!;
  return { s, co, ct };
}
const stage = async (s: AgencyState, companyId: string, contactId: string) => {
  const t = enqueueTask(
    s,
    rt,
    owner,
    {
      role: "sales_marketing",
      kind: "sm.outreach_draft",
      input: { companyId, contactId },
    },
    ctx(),
  );
  await run(s);
  return t;
};

describe("Sales & Marketing employee", () => {
  it("stages a message without creating a draft, and only a person can apply it", async () => {
    const { s, co, ct } = loaded();
    const t = await stage(s, co.id, ct.id);
    expect(t.status).toBe("awaiting_approval");
    expect(t.qa?.passed).toBe(true);
    expect(s.drafts).toHaveLength(0);
    decideTask(s, owner, t.id, "approved", undefined, ctx());
    expect(s.drafts).toHaveLength(0); // approving the output alone creates nothing
    const agent: Actor = {
      id: "bot",
      kind: "agent",
      role: "sales_marketing",
      permissions: PERMISSION_SETS.owner,
    };
    expect(() => applyApprovedDraft(s, agent, t.id, ctx())).toThrow(/Only a person/);
    const id = applyApprovedDraft(s, owner, t.id, ctx());
    expect(s.drafts.find((d) => d.id === id)?.status).toBe("draft");
    expect(() => applyApprovedDraft(s, owner, t.id, ctx())).toThrow(/already applied/);
  });
  it("nothing can be sent until a reviewer clears the outreach items, even after every approval", async () => {
    const { s, co, ct } = loaded();
    const t = await stage(s, co.id, ct.id);
    decideTask(s, owner, t.id, "approved", undefined, ctx());
    const id = applyApprovedDraft(s, owner, t.id, ctx());
    decideDraft(s, id, true, { ...ctx(), actor: "keith" });
    expect(() => prepareForSending(s, id)).toThrow(/blocked until a legal reviewer/);
    s.settings = {
      postalAddress: "1 Test Way, Buffalo, NY 14201",
      legalCleared: EMAIL_OUTREACH_ITEMS,
    }; // fixture standing in for a reviewer
    expect(() => prepareForSending(s, id)).not.toThrow();
    expect(() =>
      markSent(s, id, undefined, { ...ctx(), actor: "keith" }),
    ).not.toThrow();
  });
  it("refuses to stage for a suppressed contact, and says why", async () => {
    const { s, co, ct } = loaded();
    recordUnsubscribe(s, ct.email!, "asked", ctx());
    const t = await stage(s, co.id, ct.id);
    expect(t.status).toBe("failed");
    expect(t.error).toMatch(/suppression/);
    expect(t.result).toBeUndefined();
  });
  it("re-checks the guards when applying: a contact suppressed after approval gets no draft", async () => {
    const { s, co, ct } = loaded();
    const t = await stage(s, co.id, ct.id);
    decideTask(s, owner, t.id, "approved", undefined, ctx());
    recordUnsubscribe(s, ct.email!, "asked later", ctx());
    expect(() => applyApprovedDraft(s, owner, t.id, ctx())).toThrow(/suppression/);
    expect(s.drafts).toHaveLength(0);
  });
  it("an unclaimed company cannot be written to", async () => {
    const { s } = loaded();
    const co2 = s.companies[1]!;
    const ct2 = s.contacts.find((c) => c.companyId === co2.id)!;
    const t = await stage(s, co2.id, ct2.id);
    expect(t.status).toBe("failed");
    expect(t.error).toMatch(/Claim this company/);
  });
  it("the simulated campaign creates nothing and its counts add up", async () => {
    const { s } = loaded();
    const before = JSON.stringify({ d: s.drafts, c: s.companies, e: s.events.length });
    const t = enqueueTask(
      s,
      rt,
      owner,
      { role: "sales_marketing", kind: "sm.simulated_campaign", input: {} },
      ctx(),
    );
    await run(s);
    expect(t.status).toBe("awaiting_approval");
    expect(t.result!["eligibleCount"]).toBe(1);
    expect(t.result!["examined"]).toBe(2);
    expect(JSON.stringify(t.result!["reasons"])).toMatch(/Claim this company/);
    const after = JSON.stringify({ d: s.drafts, c: s.companies, e: s.events.length });
    expect(after.replace(/"e":\d+/, "")).toBe(before.replace(/"e":\d+/, ""));
  });
});
