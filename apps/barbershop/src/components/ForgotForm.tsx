"use client";

import { useState } from "react";
import { browserSupabase } from "@/lib/browser";
import { AccountShell } from "./AccountShell";
import { button, input } from "./ui";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    const supabase = browserSupabase();
    if (supabase === null) {
      setNote("This installation is not pointed at a database yet.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset`,
    });
    setBusy(false);
    // The same words for every address, so the page does not say who has an account.
    setNote(
      error
        ? "The request could not be made just now. Try again later."
        : "Reset requested. If that address has an account, look for an email. This page cannot confirm that one was delivered.",
    );
  }

  return (
    <AccountShell title="Reset your password">
      <form onSubmit={(e) => void ask(e)} style={{ display: "grid", gap: 10 }}>
        <input
          aria-label="Email"
          placeholder="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={input}
        />
        <button disabled={busy} style={button(!busy)}>
          Request reset
        </button>
      </form>
      {note !== null && (
        <p role="status" style={{ margin: 0, fontSize: 13 }}>
          {note}
        </p>
      )}
      <a href="/login" style={{ color: "#58a6ff", fontSize: 13 }}>
        Back to sign in
      </a>
    </AccountShell>
  );
}
