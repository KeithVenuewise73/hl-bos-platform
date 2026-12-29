import { describe, expect, it } from "vitest";

import { MAX_WAKES_PER_HOUR, wake } from "./wake.ts";
import type { MailboxEvent } from "./wake.ts";

const routine = { url: "https://example.test/fire", token: "t0ken" };
const user = { login: "Keith" };
const task: MailboxEvent = {
  action: "opened",
  issue: { number: 7, title: "[TASK] x", body: "Action: research", user },
};
const comment = (body: string, login = "Keith"): MailboxEvent => ({
  action: "created",
  issue: task.issue,
  comment: { id: 1, body, user: { login } },
});

/** A stand-in for the routine endpoint. Nothing leaves the machine. */
const endpoint = (status = 200) => {
  const calls: RequestInit[] = [];
  const send = ((_: unknown, init: RequestInit) => {
    calls.push(init);
    return Promise.resolve(new Response("{}", { status }));
  }) as typeof fetch;
  return { calls, send };
};

describe("waking Claude", () => {
  it("wakes for a new task and for a follow-up, passing none of its words on", async () => {
    const e = endpoint();
    for (const event of [
      task,
      comment("FOLLOW-UP\nsecret words"),
      comment("[FOLLOW-UP] secret words"),
    ])
      expect(await wake(event, ["keith"], 0, routine, e.send)).toBe("woken");
    expect(e.calls).toHaveLength(3);
    expect(e.calls[1]!.body).not.toContain("secret words");
  });

  it.each([
    ["Claude's own reply", comment("<!-- hlg-bridge:claude key=k status=done -->")],
    ["ordinary chat", comment("Thanks")],
    ["a stranger", comment("FOLLOW-UP", "mallory")],
    ["an edit", { ...task, action: "edited" }],
    ["a pull request", { ...task, issue: { ...task.issue, pull_request: {} } }],
  ])("ignores %s", async (_, event) => {
    const e = endpoint();
    expect(await wake(event, ["Keith"], 0, routine, e.send)).toBe("ignored");
    expect(e.calls).toHaveLength(0);
  });

  it("stops at the hourly cap", async () => {
    const e = endpoint();
    expect(await wake(task, ["Keith"], MAX_WAKES_PER_HOUR, routine, e.send)).toBe(
      "capped",
    );
    expect(e.calls).toHaveLength(0);
  });

  it("fails visibly, without the token, when the routine refuses", async () => {
    const failed = wake(task, ["Keith"], 0, routine, endpoint(429).send);
    await expect(failed).rejects.toThrow("HTTP 429");
    await expect(failed).rejects.not.toThrow("t0ken");
  });
});
