"use client";

import { useState, useTransition } from "react";
import type { Result } from "@/app/shop/[tenant]/actions";
import { Note } from "./SalonScreens";
import { button, input } from "./ui";

export function InviteForm({
  invite,
}: {
  invite: (email: string) => Promise<Result & { token?: string }>;
}) {
  const [email, setEmail] = useState("");
  const [r, setR] = useState<(Result & { token?: string }) | null>(null);
  const [busy, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setR(await invite(email)));
      }}
      style={{ display: "grid", gap: 10, marginBottom: 12 }}
    >
      <input
        aria-label="Staff email"
        placeholder="Their email address"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={input}
      />
      <button disabled={busy} style={{ ...button(!busy), justifySelf: "start" }}>
        Make invitation link
      </button>
      <Note r={r} />
      {r?.token !== undefined && (
        <>
          <input
            aria-label="Invitation link"
            readOnly
            // in the fragment, so the token never reaches a server log
            value={`${window.location.origin}/join#${r.token}`}
            onFocus={(e) => e.target.select()}
            style={input}
          />
          <p style={{ margin: 0, fontSize: 13, color: "#8b949e" }}>
            Copy it now. It is not shown again, works once and lasts 7 days.
          </p>
        </>
      )}
    </form>
  );
}
