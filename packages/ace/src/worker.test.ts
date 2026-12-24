import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import type { AiProvider, AiRequest } from "@hl-bos/agency-os";
import { beforeEach, describe, expect, it } from "vitest";

import { recordSpendAuthorization } from "./providers.ts";
import { createTask, emergencyStop } from "./engine.ts";
import { FileAceRepository } from "./store.ts";
import { PERSON, REVIEW_DIMENSIONS } from "./types.ts";
import type { Ctx } from "./types.ts";
import { runCycle } from "./worker.ts";

let n = 0;
const ctx: Ctx = {
  now: () => new Date("2026-12-23T12:00:00Z"),
  newId: () => `id-${++n}`,
};
const review = (verdict: string) =>
  JSON.stringify({
    verdict,
    findings: Object.fromEntries(
      REVIEW_DIMENSIONS.map((d) => [d, { rating: "pass", note: "ok" }]),
    ),
  });

const calls: string[] = [];
const fake = (name: string, answer: (r: AiRequest) => string): AiProvider => ({
  name,
  complete: (r) => {
    calls.push(`${name}:${r.purpose}`);
    return Promise.resolve({ text: answer(r), inputTokens: 100, outputTokens: 100 });
  },
});
const providers = (reviewText: string) => ({
  openai: fake("openai", () => "A plan."),
  anthropic: fake("anthropic", () => reviewText),
});

let repo: FileAceRepository;
beforeEach(async () => {
  calls.length = 0;
  repo = new FileAceRepository(await mkdtemp(path.join(os.tmpdir(), "ace-w-")));
});
const authorize = (cents: number) =>
  repo.update((s) => {
    recordSpendAuthorization(s, PERSON, cents, ctx);
    for (const v of ["openai", "anthropic"] as const)
      Object.assign(s.spend.vendors[v], {
        model: "m",
        inputCentsPerMTok: 100,
        outputCentsPerMTok: 500,
      });
  });

describe("unattended cycle", () => {
  it("counts an undeliverable answer as an attempt instead of looping on it", async () => {
    await authorize(500);
    await repo.update((s) =>
      createTask(
        s,
        PERSON,
        {
          key: "safe",
          title: "Safeguarded",
          brief: "b",
          division: "d",
          ownerRole: "cro",
          reviewerRole: "cto",
          safeguards: ["rollback"],
          priority: 0,
        },
        ctx,
      ),
    );
    const cycle = () =>
      runCycle(repo, {
        providers: {
          openai: fake("openai", () => "A plan."),
          anthropic: fake("anthropic", () => "A plan."),
        },
        ctx,
        maxCalls: 1,
      });
    const task = async () => (await repo.load()).tasks.find((t) => t.key === "safe")!;
    await cycle();
    expect([(await task()).status, (await task()).attempts]).toEqual(["assigned", 1]);
    // Three tries each by both providers, then it goes to Keith instead of being tried again.
    for (let i = 0; i < 8; i++) await cycle();
    expect((await task()).status).toBe("blocked");
    expect((await repo.load()).escalations).toHaveLength(1);
  });

  it("makes no paid request without authorization", async () => {
    const r = await runCycle(repo, { providers: providers(review("approve")), ctx });
    expect(calls).toEqual([]);
    expect(r.refusals).toContain("Paid AI has not been authorized.");
  });

  it("runs the work and has the other provider review it, recording the cost", async () => {
    await authorize(500);
    await runCycle(repo, { providers: providers(review("approve")), ctx, maxCalls: 2 });
    const s = await repo.load();
    expect(calls).toEqual(["openai:ace.task", "anthropic:ace.review"]);
    expect(s.tasks[0]?.status).toBe("completed");
    expect(s.tasks[0]?.assurance).toBe("independent");
    expect(s.usage).toHaveLength(2);
    expect(s.usage.every((u) => u.costCents > 0)).toBe(true);
    expect(s.reports).toHaveLength(1);
  });

  it("never treats an unreadable review as approval, and escalates after three", async () => {
    await authorize(500);
    for (let i = 0; i < 4; i++)
      await runCycle(repo, { providers: providers("Looks great!"), ctx, maxCalls: 2 });
    const t = (await repo.load()).tasks[0]!;
    expect(t.status).toBe("blocked");
    expect(t.reviews).toEqual([]);
  });

  it("stops revising after the limit", async () => {
    await authorize(5000);
    for (let i = 0; i < 4; i++)
      await runCycle(repo, {
        providers: providers(review("revise")),
        ctx,
        maxCalls: 2,
      });
    const s = await repo.load();
    expect(s.tasks[0]?.status).toBe("blocked");
    expect(s.tasks[0]?.revisions).toBe(2);
    expect(s.escalations).toHaveLength(1);
  });

  it("does nothing while stopped", async () => {
    await authorize(500);
    await repo.update((s) => emergencyStop(s, PERSON, "test", ctx));
    const r = await runCycle(repo, { providers: providers(review("approve")), ctx });
    expect([r.stopped, r.scheduled, r.calls, calls.length]).toEqual([true, 0, 0, 0]);
  });
});
