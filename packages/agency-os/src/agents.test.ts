import { describe, expect, it } from "vitest";

import {
  AgentRuntime,
  MemoryRepository,
  MockAiProvider,
  PERMISSION_SETS,
  PERM,
  PermanentTaskError,
  RETRY_BASE_MS,
  approvalInbox,
  agentSpendCents,
  cancelTask,
  costByAgent,
  decideTask,
  emptyState,
  enqueueTask,
  recoverStale,
  runNext,
  taskCostCents,
  type Actor,
  type AgencyState,
  type Ctx,
  type KindSpec,
  type QaReport,
} from "./index.ts";

let clock = new Date("2026-12-19T12:00:00Z");
let n = 0;
const ctx = (): Ctx => ({ now: () => clock, newId: () => `id${++n}`, actor: "test" });
const person = (p: readonly string[] = PERMISSION_SETS.owner, id = "keith"): Actor => ({
  id,
  kind: "person",
  permissions: p,
});
const rdAgent: Actor = {
  id: "agent:rd",
  kind: "agent",
  role: "research_development",
  permissions: PERMISSION_SETS.agent,
};
const runner = person(PERMISSION_SETS.operator, "runner");
const pass = (): QaReport => ({
  passed: true,
  checks: [{ name: "ok", passed: true, detail: "" }],
});

const priced = (extra: Record<string, unknown> = {}): AgencyState => {
  const s = emptyState();
  s.settings = {
    ai: {
      enabled: true,
      inputCentsPerMTok: 100,
      outputCentsPerMTok: 500,
      maxOutputTokens: 500,
      dailyCalls: 1000,
      dailyCostCents: 1_000_000,
      ...extra,
    },
  };
  return s;
};

function rtWith(handler: KindSpec["handler"], qa: KindSpec["qa"] = pass): AgentRuntime {
  const rt = new AgentRuntime();
  rt.registerKind({
    kind: "t.work",
    role: "research_development",
    requiresApproval: true,
    handler,
    qa,
  });
  return rt;
}
const noSave = () => Promise.resolve();
const deps = (
  rt: AgentRuntime,
  provider?: MockAiProvider,
  persist: (s: AgencyState) => Promise<void> = noSave,
) => ({
  rt,
  provider,
  persist,
});
const queue = (s: AgencyState, rt: AgentRuntime, a: Actor = person()) =>
  enqueueTask(s, rt, a, { role: "research_development", kind: "t.work" }, ctx());

describe("runtime: registration refuses anything that could act outside the system", () => {
  it("refuses a kind that claims an external effect", () => {
    const rt = new AgentRuntime();
    expect(() =>
      rt.registerKind({
        kind: "x.send",
        role: "sales_marketing",
        requiresApproval: true,
        external: true,
        handler: () => Promise.resolve({ result: {} }),
        qa: pass,
      }),
    ).toThrow(/no way to contact anyone/);
  });
  it("refuses a kind that skips approval (L2 is an owner decision, not a flag)", () => {
    const rt = new AgentRuntime();
    expect(() =>
      rt.registerKind({
        kind: "x.auto",
        role: "research_development",
        requiresApproval: false,
        handler: () => Promise.resolve({ result: {} }),
        qa: pass,
      }),
    ).toThrow(/skips approval/);
  });
  it("refuses a duplicate kind and an unknown role", () => {
    const rt = rtWith(() => Promise.resolve({ result: {} }));
    expect(() =>
      rt.registerKind({
        kind: "t.work",
        role: "research_development",
        requiresApproval: true,
        handler: () => Promise.resolve({ result: {} }),
        qa: pass,
      }),
    ).toThrow(/already registered/);
    expect(() =>
      rt.registerKind({
        kind: "t.x",
        role: "nobody" as never,
        requiresApproval: true,
        handler: () => Promise.resolve({ result: {} }),
        qa: pass,
      }),
    ).toThrow(/Unknown role/);
  });
});

describe("runtime: permissions", () => {
  const rt = rtWith(() => Promise.resolve({ result: { a: 1 } }));
  it("a viewer cannot queue, run or cancel", async () => {
    const s = emptyState();
    const v = person(PERMISSION_SETS.viewer, "v");
    expect(() => queue(s, rt, v)).toThrow(/Not permitted/);
    const t = queue(s, rt);
    await expect(runNext(s, v, deps(rt), ctx())).rejects.toThrow(/Not permitted/);
    expect(() => cancelTask(s, v, t.id, "x", ctx())).toThrow(/Not permitted/);
  });
  it("an AI employee can queue and run only its own role, and can never decide", async () => {
    const s = emptyState();
    expect(() =>
      enqueueTask(s, rt, rdAgent, { role: "sales_marketing", kind: "t.work" }, ctx()),
    ).toThrow(/belongs to research_development/);
    const t = queue(s, rt, rdAgent);
    await runNext(s, rdAgent, deps(rt), ctx());
    expect(t.status).toBe("awaiting_approval");
    expect(() => decideTask(s, rdAgent, t.id, "approved", undefined, ctx())).toThrow(
      /Only a person/,
    );
    // even an agent handed the decide permission is refused
    const sneaky: Actor = {
      ...rdAgent,
      permissions: [...PERMISSION_SETS.agent, PERM.decide],
    };
    expect(() => decideTask(s, sneaky, t.id, "approved", undefined, ctx())).toThrow(
      /Only a person/,
    );
    expect(t.status).toBe("awaiting_approval");
  });
  it("an operator without the decide permission cannot approve", async () => {
    const s = emptyState();
    const t = queue(s, rt);
    await runNext(s, runner, deps(rt), ctx());
    expect(() => decideTask(s, runner, t.id, "approved", undefined, ctx())).toThrow(
      /Not permitted/,
    );
  });
});

describe("runtime: approval gate", () => {
  const rt = rtWith(() => Promise.resolve({ result: { answer: 42 } }));
  it("holds output for a person; approval and rejection are final and audited", async () => {
    const s = emptyState();
    const a = queue(s, rt);
    const b = queue(s, rt);
    await runNext(s, runner, deps(rt), ctx());
    await runNext(s, runner, deps(rt), ctx());
    expect(approvalInbox(s).map((x) => x.id)).toEqual([a.id, b.id]);
    expect(a.result).toEqual({ answer: 42 });
    expect(() => decideTask(s, person(), b.id, "rejected", "  ", ctx())).toThrow(
      /needs a reason/,
    );
    decideTask(s, person(), a.id, "approved", undefined, ctx());
    decideTask(s, person(), b.id, "rejected", "not useful", ctx());
    expect(a.status).toBe("approved");
    expect(b.status).toBe("rejected");
    expect(approvalInbox(s)).toHaveLength(0);
    expect(() =>
      decideTask(s, person(), a.id, "rejected", "changed mind", ctx()),
    ).toThrow(/awaiting approval/);
    const types = s.events.map((e) => e.type);
    for (const ty of [
      "agent_task_queued",
      "agent_task_started",
      "agent_task_ready_for_approval",
      "agent_task_approved",
      "agent_task_rejected",
    ])
      expect(types).toContain(ty);
  });
  it("a queued or unfinished task cannot be approved", () => {
    const s = emptyState();
    const t = queue(s, rt);
    expect(() => decideTask(s, person(), t.id, "approved", undefined, ctx())).toThrow(
      /awaiting approval/,
    );
  });
});

describe("runtime: quality gate", () => {
  it("a failed check keeps the output out of the inbox and does not store it", async () => {
    const rt = rtWith(
      () => Promise.resolve({ result: { secret: "draft" } }),
      () => ({
        passed: false,
        checks: [{ name: "claims_clean", passed: false, detail: "bad" }],
      }),
    );
    const s = emptyState();
    const t = queue(s, rt);
    await runNext(s, runner, deps(rt), ctx());
    expect(t.status).toBe("failed");
    expect(t.result).toBeUndefined();
    expect(t.qa?.passed).toBe(false);
    expect(t.error).toMatch(/claims_clean/);
    expect(approvalInbox(s)).toHaveLength(0);
    expect(s.events.map((e) => e.type)).toContain("agent_task_qa_failed");
  });
});

describe("runtime: retries", () => {
  it("retries with backoff, does not run early, then succeeds", async () => {
    let calls = 0;
    const rt = rtWith(() => {
      calls++;
      if (calls < 3) return Promise.reject(new Error("temporary glitch"));
      return Promise.resolve({ result: { ok: true } });
    });
    const s = emptyState();
    const t = queue(s, rt);
    await runNext(s, runner, deps(rt), ctx());
    expect(t.status).toBe("queued");
    expect(t.attempts).toBe(1);
    // not due yet
    expect(await runNext(s, runner, deps(rt), ctx())).toBeUndefined();
    clock = new Date(clock.getTime() + RETRY_BASE_MS + 1);
    await runNext(s, runner, deps(rt), ctx());
    expect(t.attempts).toBe(2);
    expect(t.status).toBe("queued");
    clock = new Date(clock.getTime() + 2 * RETRY_BASE_MS + 1);
    await runNext(s, runner, deps(rt), ctx());
    expect(t.status).toBe("awaiting_approval");
    expect(t.attempts).toBe(3);
    expect(calls).toBe(3);
  });
  it("fails when attempts run out, and fails at once on a permanent error", async () => {
    const rt = rtWith(() => Promise.reject(new Error("always")));
    const s = emptyState();
    const t = enqueueTask(
      s,
      rt,
      person(),
      { role: "research_development", kind: "t.work", maxAttempts: 2 },
      ctx(),
    );
    await runNext(s, runner, deps(rt), ctx());
    clock = new Date(clock.getTime() + 10 * RETRY_BASE_MS);
    await runNext(s, runner, deps(rt), ctx());
    expect(t.status).toBe("failed");
    expect(t.attempts).toBe(2);
    const rt2 = rtWith(() => Promise.reject(new PermanentTaskError("bad input")));
    const s2 = emptyState();
    const t2 = queue(s2, rt2);
    await runNext(s2, runner, deps(rt2), ctx());
    expect(t2.status).toBe("failed");
    expect(t2.attempts).toBe(1);
  });
  it("recovers a task whose runner died, counting the attempt", () => {
    const rt = rtWith(() => Promise.resolve({ result: {} }));
    const s = emptyState();
    const t = queue(s, rt);
    t.status = "running";
    t.attempts = 1;
    t.leaseUntil = new Date(clock.getTime() - 1000).toISOString();
    expect(recoverStale(s, ctx())).toBe(1);
    expect(t.status).toBe("queued");
    t.status = "running";
    t.attempts = t.maxAttempts;
    t.leaseUntil = new Date(clock.getTime() - 1000).toISOString();
    recoverStale(s, ctx());
    expect(t.status).toBe("failed");
  });
});

describe("runtime: cancellation", () => {
  const rt0 = rtWith(() => Promise.resolve({ result: {} }));
  it("cancels queued and awaiting-approval tasks at once; terminal tasks cannot be canceled", async () => {
    const s = emptyState();
    const q = queue(s, rt0);
    cancelTask(s, person(), q.id, "not needed", ctx());
    expect(q.status).toBe("canceled");
    const w = queue(s, rt0);
    await runNext(s, runner, deps(rt0), ctx());
    expect(w.status).toBe("awaiting_approval");
    cancelTask(s, person(), w.id, "changed plan", ctx());
    expect(w.status).toBe("canceled");
    expect(() => cancelTask(s, person(), w.id, "again", ctx())).toThrow(
      /already canceled/,
    );
  });
  it("a cancel during a run discards the result but keeps the money it already spent on the books", async () => {
    const s = priced();
    const provider = new MockAiProvider(() => "x".repeat(40));
    const hook: { cancel?: () => void } = {};
    const rt = rtWith(async (t) => {
      await t.ai(
        { purpose: "p", system: "s", prompt: "p" },
        (x) => x,
        () => "fb",
      );
      hook.cancel?.();
      return { result: { done: true } };
    });
    const t = queue(s, rt);
    hook.cancel = () => cancelTask(s, person(), t.id, "stop", ctx());
    await runNext(s, runner, deps(rt, provider), ctx());
    expect(t.status).toBe("canceled");
    expect(t.result).toBeUndefined();
    expect(taskCostCents(s, t.id).calls).toBe(1);
    expect(taskCostCents(s, t.id).costCents).toBeGreaterThan(0);
  });
});

describe("runtime: cost attribution and budgets", () => {
  it("attributes every AI call to the employee and the task, through the real budget path", async () => {
    const s = priced();
    const provider = new MockAiProvider(() => "answer");
    const rt = rtWith(async (t) => {
      const o = await t.ai(
        { purpose: "p", system: "s", prompt: "p" },
        (x) => x,
        () => "fb",
      );
      return { result: { text: o.value, by: o.by } };
    });
    const t = queue(s, rt);
    await runNext(s, runner, deps(rt, provider), ctx());
    expect(t.result).toEqual({ text: "answer", by: "ai" });
    const u = s.aiUsage![0]!;
    expect(u.agent).toBe("research_development");
    expect(u.taskId).toBe(t.id);
    expect(u.provider).toBe("mock");
    expect(u.status).toBe("settled");
    expect(costByAgent(s, clock)[0]!.agent).toBe("research_development");
    expect(taskCostCents(s, t.id).costCents).toBe(u.costCents);
  });
  it("with AI switched off the employee still works on its fallback and spends nothing", async () => {
    const s = emptyState();
    const provider = new MockAiProvider(() => "answer");
    const rt = rtWith(async (t) => {
      const o = await t.ai(
        { purpose: "p", system: "s", prompt: "p" },
        (x) => x,
        () => "fb",
      );
      return { result: { by: o.by } };
    });
    const t = queue(s, rt);
    await runNext(s, runner, deps(rt, provider), ctx());
    expect(t.result).toEqual({ by: "fallback" });
    expect(provider.calls).toBe(0);
    expect(taskCostCents(s, t.id).costCents).toBe(0);
  });
  it("a per-employee monthly cap stops that employee's AI calls and uses the fallback", async () => {
    const s = priced();
    s.settings!.agentMonthlyCapCents = { research_development: 0.0001 };
    const provider = new MockAiProvider(() => "answer");
    const rt = rtWith(async (t) => {
      const o = await t.ai(
        { purpose: "p", system: "s", prompt: "p" },
        (x) => x,
        () => "fb",
      );
      return { result: { by: o.by } };
    });
    const t = queue(s, rt);
    await runNext(s, runner, deps(rt, provider), ctx());
    expect(t.result).toEqual({ by: "fallback" });
    expect(provider.calls).toBe(0);
    expect(agentSpendCents(s, "research_development", clock)).toBe(0);
  });
  it("a billed-but-rejected answer still counts against the task", async () => {
    const s = priced();
    const provider = new MockAiProvider(
      () => "x",
      [{ kind: "billed", inputTokens: 1000, outputTokens: 500 }],
    );
    const rt = rtWith(async (t) => {
      const o = await t.ai(
        { purpose: "p", system: "s", prompt: "p" },
        (x) => x,
        () => "fb",
      );
      return { result: { by: o.by } };
    });
    const t = queue(s, rt);
    await runNext(s, runner, deps(rt, provider), ctx());
    expect(t.result).toEqual({ by: "fallback" });
    expect(taskCostCents(s, t.id).costCents).toBeGreaterThan(0);
  });
});

describe("runtime: persistence", () => {
  it("saves the claim before the work starts and the outcome after, and survives a reload", async () => {
    const repo = new MemoryRepository();
    const s = emptyState();
    const seen: string[] = [];
    const rt = rtWith(() => Promise.resolve({ result: { k: "v" } }));
    const t = queue(s, rt);
    await repo.save(s);
    await runNext(
      s,
      runner,
      deps(rt, undefined, async (st) => {
        seen.push(st.agentTasks![0]!.status);
        await repo.save(st);
      }),
      ctx(),
    );
    expect(seen).toEqual(["running", "awaiting_approval"]);
    const back = await repo.load();
    expect(back.agentTasks![0]!.id).toBe(t.id);
    expect(back.agentTasks![0]!.status).toBe("awaiting_approval");
    expect(back.agentTasks![0]!.result).toEqual({ k: "v" });
  });
  it("runs higher priority first, then oldest", async () => {
    const rt = rtWith(() => Promise.resolve({ result: {} }));
    const s = emptyState();
    const a = queue(s, rt);
    clock = new Date(clock.getTime() + 1000);
    const b = enqueueTask(
      s,
      rt,
      person(),
      { role: "research_development", kind: "t.work", priority: 5 },
      ctx(),
    );
    const first = await runNext(s, runner, deps(rt), ctx());
    expect(first!.id).toBe(b.id);
    const second = await runNext(s, runner, deps(rt), ctx());
    expect(second!.id).toBe(a.id);
  });
});
