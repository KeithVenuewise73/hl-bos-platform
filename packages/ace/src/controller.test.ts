import { describe, expect, it } from "vitest";

import {
  OVERDUE_HOURS,
  alternatives,
  falseCompletions,
  followUps,
  pendingPatches,
  record,
} from "./controller.ts";
import { advance, newLoop, problemsIn, type Loop, type LoopEvent } from "./loop.ts";
import type { Portfolio } from "./portfolio.ts";

const at = "2026-01-01T00:00:00Z";
let n = 0;
const event = (kind: LoopEvent["kind"], more: Partial<LoopEvent> = {}): LoopEvent => ({
  id: `c${++n}`,
  kind,
  by: "I",
  at,
  note: "what happened",
  evidence: "https://example.test/e",
  ...more,
});
const started = () => record(newLoop("I", "R"), event("start"));
const block = (loop: Loop, approach: string, note = "git push was refused") =>
  record(loop, event("blocked", { approach, note, by: loop.owner }));

const portfolio = (loop: Loop): Portfolio => ({
  projects: [
    {
      name: "P",
      kind: "internal",
      tasks: [{ title: "T", state: "executing", issue: 7, loop }],
    },
  ],
});

describe("a technical blocker", () => {
  it("stays with engineering, refuses the same route twice and is bounded", () => {
    const one = block(started(), "push to the product branch");
    expect([one.stage, one.owner, one.failures]).toEqual(["implementing", "I", 0]);
    expect(() => block(one, "  Push to the  product branch")).toThrow("different one");
    const three = block(block(one, "second"), "third");
    expect([three.stage, three.resume]).toEqual(["exception", "implementing"]);
    expect(problemsIn(three)).toBeUndefined();
    const again = record(three, event("retry"));
    expect(() => block(again, "second")).toThrow("different one");
    expect(block(again, "fourth").stage).toBe("exception");
  });

  it("counts afresh once the work moves", () => {
    const moved = record(block(started(), "a"), event("submit"));
    expect(block(moved, "a").stage).toBe("in_review");
  });

  it("needs an approach, evidence and the person holding the task", () => {
    const e = { approach: "a" };
    expect(() => record(started(), event("blocked"))).toThrow("approach");
    expect(() => record(started(), event("blocked", { ...e, evidence: "" }))).toThrow(
      "evidence",
    );
    expect(() => record(started(), event("blocked", { ...e, by: "R" }))).toThrow(
      "only I",
    );
  });

  it("suggests a route that has not been tried", () => {
    const one = block(started(), "push");
    const [route] = alternatives(one);
    expect(route).toContain("review patch");
    expect(alternatives(block(one, route!))).not.toContain(route);
    expect(alternatives(block(started(), "x", "unheard of"))).toEqual([]);
  });
});

describe("an owner gate", () => {
  it("names a real owner cause, and technical is not one", () => {
    expect(() => record(started(), event("owner_needed"))).toThrow("give a cause");
    expect(() =>
      record(started(), event("owner_needed", { cause: "technical" as never })),
    ).toThrow("is blocked");
    expect(record(started(), event("owner_needed", { cause: "spend" })).owner).toBe(
      "owner",
    );
  });

  it("still replays a gate recorded before causes existed", () => {
    expect(problemsIn(advance(started(), event("owner_needed")))).toBeUndefined();
  });
});

describe("following up", () => {
  const review = () => record(started(), event("submit"));

  it("lists a pending review and when it is overdue", () => {
    const later = (hours: number) => new Date(Date.parse(at) + hours * 3_600_000);
    const [soon] = followUps(portfolio(review()), later(1));
    expect(soon).toMatchObject({ stage: "in_review", with: "R", overdue: false });
    expect(followUps(portfolio(review()), later(OVERDUE_HOURS))[0]!.overdue).toBe(true);
    expect(followUps(portfolio(newLoop("I", "R")), later(1))[0]!.overdue).toBe(true);
  });

  it("flags done in the mailbox while the work is open", () => {
    const issues = [{ number: 7, title: "x", status: "done" }];
    expect(falseCompletions(portfolio(review()), issues)[0]).toContain("in review");
    expect(falseCompletions(portfolio(review()), [])).toEqual([]);
  });

  it("lists open review patches, oldest first", () => {
    const pull = (number: number, title: string, day: number) => ({
      number,
      title,
      created_at: `2026-01-0${day}T00:00:00Z`,
    });
    const found = pendingPatches(
      [pull(1, "new patch", 2), pull(2, "notes", 1), pull(3, "old Patches", 1)],
      new Date("2026-01-03T00:00:00Z"),
    );
    expect(found.map((p) => p.number)).toEqual([3, 1]);
  });
});
