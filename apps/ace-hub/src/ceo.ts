import type { AceState } from "@hl-bos/ace";
import { EMPLOYEES, morningReport } from "@hl-bos/ace";

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

const page = (body: string) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>HLG AI team</title><style>body{font:16px/1.5 system-ui;max-width:42rem;margin:0 auto;padding:1rem}button,input{font:inherit;padding:.5rem .8rem;margin:.2rem 0}pre{white-space:pre-wrap;background:#f4f4f4;padding:1rem}fieldset{margin:1rem 0}@media(prefers-color-scheme:dark){body{background:#111;color:#eee}pre{background:#1c1c1c}}</style></head><body><h1>HLG AI team</h1>${body}</body></html>`;

export const loginPage = (message = "") =>
  page(
    `<p>${esc(message)}</p><form method="post" action="/ceo/login"><label>Your access key <input type="password" name="key" required autocomplete="current-password"></label> <button>Sign in</button></form>`,
  );

const form = (
  action: string,
  label: string,
  hidden: Record<string, string> = {},
  extra = "",
) =>
  `<form method="post" action="/ceo/${action}">${Object.entries(hidden)
    .map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`)
    .join("")}${extra}<button>${esc(label)}</button></form>`;

export function ceoPage(s: AceState, now: Date, message = "") {
  const pending = s.approvals.filter((a) => a.status === "pending");
  const blocked = s.tasks.filter((t) => t.status === "blocked");
  return page(
    [
      message && `<p><strong>${esc(message)}</strong></p>`,
      s.stop.active
        ? form("resume", "Lift the emergency stop")
        : form("stop", "EMERGENCY STOP", { reason: "Pressed on the CEO page" }),
      `<h2>Decisions (${pending.length})</h2>`,
      ...pending.map(
        (a) =>
          `<fieldset><legend>${esc(a.summary)}</legend><p>${esc(s.tasks.find((t) => t.id === a.taskId)?.brief ?? "")}</p><p><strong>Recommendation:</strong> ${esc(a.recommendation ?? "none")}</p>${(a.evidence ?? []).map((x) => `<p>Evidence: ${esc(x)}</p>`).join("")}${form("decide", "Approve", { id: a.id, verdict: "approve" })}${form("decide", "Reject", { id: a.id, verdict: "reject" }, '<input name="reason" placeholder="Why" required> ')}</fieldset>`,
      ),
      `<h2>Blocked (${blocked.length})</h2>`,
      ...blocked.map(
        (t) =>
          `<fieldset><legend>${esc(t.title)}</legend><p>${esc(t.blockedReason ?? "")}</p>${form("unblock", "Send answer", { id: t.id }, '<input name="answer" placeholder="Your answer" required> ')}</fieldset>`,
      ),
      "<h2>AI employees</h2>",
      ...EMPLOYEES.map((e) => {
        const on = s.activeEmployees.includes(e.id);
        return form(
          "employee",
          `${on ? "Switch off" : "Switch on"} ${e.id} ${e.title}${on ? " (on)" : ""}`,
          {
            id: e.id,
            active: on ? "" : "1",
          },
        );
      }),
      "<h2>Monthly AI spending limit</h2>",
      `<p>Now $${(s.spend.authorizedMonthlyCents / 100).toFixed(2)}. Nothing paid runs at $0. The most allowed is $50.</p>`,
      form(
        "spend",
        "Set limit",
        {},
        '<input name="dollars" type="number" min="0" max="50" step="1" required> ',
      ),
      "<h2>Report</h2>",
      `<pre>${esc(morningReport(s, now))}</pre>`,
      form("logout", "Sign out"),
    ]
      .filter(Boolean)
      .join(""),
  );
}
