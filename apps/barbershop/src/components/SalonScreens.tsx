"use client";

import { useState, useTransition } from "react";
import { book, cancel, complete, move } from "@/app/salon/[tenant]/actions";
import type { Result } from "@/app/shop/[tenant]/actions";
import type { Board, Day } from "@/lib/salon";
import { button, input } from "./ui";

export function Note({ r }: { r: Result | null }) {
  if (r === null) return null;
  return (
    <p
      role="status"
      style={{ margin: "10px 0 0", fontSize: 13, color: r.ok ? "#3fb950" : "#f85149" }}
    >
      {r.message}
    </p>
  );
}

/** A form whose answer, good or bad, is shown under it. */
export function ActionForm({
  action,
  submit,
  children,
}: {
  action: (form: FormData) => Promise<Result>;
  submit: string;
  children: React.ReactNode;
}) {
  const [r, setR] = useState<Result | null>(null);
  const [busy, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        start(async () => setR(await action(form)));
      }}
      style={{ display: "grid", gap: 10 }}
    >
      {children}
      <button disabled={busy} style={{ ...button(!busy), justifySelf: "start" }}>
        {submit}
      </button>
      <Note r={r} />
    </form>
  );
}

/** Who is it for, then which free time. */
export function BookForm({
  tenantId,
  serviceId,
  stylistId,
  slots,
}: {
  tenantId: string;
  serviceId: string;
  stylistId: string;
  slots: { startsAt: string; label: string }[];
}) {
  const [who, setWho] = useState({ name: "", phone: "", email: "" });
  const [r, setR] = useState<Result | null>(null);
  const [busy, start] = useTransition();
  const field = (key: keyof typeof who, label: string, type: string) => (
    <input
      aria-label={label}
      placeholder={label}
      type={type}
      value={who[key]}
      onChange={(e) => setWho({ ...who, [key]: e.target.value })}
      style={input}
    />
  );
  return (
    <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
      {field("name", "Customer name", "text")}
      {field("phone", "Phone", "tel")}
      {field("email", "Email", "email")}
      <div>
        {slots.map((s) => (
          <button
            key={s.startsAt}
            type="button"
            disabled={busy}
            style={{ ...button(!busy, "#0d1117"), margin: "0 6px 6px 0" }}
            onClick={() =>
              start(async () =>
                setR(
                  await book(
                    tenantId,
                    serviceId,
                    stylistId,
                    s.startsAt,
                    who.name,
                    who.phone,
                    who.email,
                  ),
                ),
              )
            }
          >
            {s.label}
          </button>
        ))}
      </div>
      <Note r={r} />
    </div>
  );
}

export function Appointment({
  tenantId,
  date,
  appointment: a,
  stylists,
}: {
  tenantId: string;
  date: string;
  appointment: Day["appointments"][number];
  stylists: Board["stylists"];
}) {
  const [mode, setMode] = useState<"idle" | "move" | "cancel">("idle");
  const [to, setTo] = useState({ date, time: a.time, stylist: a.stylistId });
  const [reason, setReason] = useState("");
  const [r, setR] = useState<Result | null>(null);
  const [busy, start] = useTransition();
  const act = (work: () => Promise<Result>) =>
    start(async () => {
      const res = await work();
      setR(res);
      if (res.ok) setMode("idle");
    });
  const small = { ...button(!busy, "#21262d"), padding: "6px 12px" };
  return (
    <div
      data-appointment={a.customer}
      style={{ borderTop: "1px solid #21262d", padding: "10px 0" }}
    >
      <div style={{ fontSize: 14 }}>
        <strong>{a.time}</strong> <span>{a.customer}</span>
        <span style={{ color: "#8b949e" }}>
          {" "}
          · {a.service} · {a.stylist} · {a.status.replace("_", "-")}
          {a.reason !== null && ` · ${a.reason}`}
        </span>
      </div>
      {a.status === "booked" && mode === "idle" && (
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <button style={small} onClick={() => setMode("move")}>
            Move
          </button>
          <button style={small} onClick={() => setMode("cancel")}>
            Cancel
          </button>
          <button
            style={small}
            disabled={busy}
            onClick={() => act(() => complete(tenantId, a.id))}
          >
            Done
          </button>
        </div>
      )}
      {mode === "move" && (
        <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
          <input
            aria-label="New day"
            type="date"
            value={to.date}
            onChange={(e) => setTo({ ...to, date: e.target.value })}
            style={input}
          />
          <input
            aria-label="New time"
            type="time"
            value={to.time}
            onChange={(e) => setTo({ ...to, time: e.target.value })}
            style={input}
          />
          <select
            aria-label="Stylist"
            value={to.stylist}
            onChange={(e) => setTo({ ...to, stylist: e.target.value })}
            style={input}
          >
            {stylists
              .filter((s) => s.serviceIds.includes(a.serviceId))
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
          <button
            style={small}
            disabled={busy}
            onClick={() =>
              act(() => move(tenantId, a.id, to.stylist, to.date, to.time))
            }
          >
            Confirm new time
          </button>
        </div>
      )}
      {mode === "cancel" && (
        <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
          <input
            placeholder="Why? (kept on the record)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={input}
          />
          <button
            style={small}
            disabled={busy}
            onClick={() => act(() => cancel(tenantId, a.id, reason))}
          >
            Confirm cancellation
          </button>
        </div>
      )}
      <Note r={r} />
    </div>
  );
}
