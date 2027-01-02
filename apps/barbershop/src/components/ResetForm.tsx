"use client";

import { useEffect, useState } from "react";
import { browserSupabase } from "@/lib/browser";
import { MIN_PASSWORD } from "@/lib/account";
import { AccountShell } from "./AccountShell";
import { button, input } from "./ui";

export function ResetForm() {
  // undefined while the link is still being read
  const [ready, setReady] = useState<boolean | undefined>(undefined);
  const [password, setPassword] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // The browser client exchanges the code in the link before this resolves.
    const supabase = browserSupabase();
    if (supabase === null) {
      setReady(false);
      return;
    }
    void supabase.auth.getSession().then(({ data }) => setReady(data.session !== null));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const supabase = browserSupabase();
    if (supabase === null) return;
    if (password.length < MIN_PASSWORD) {
      setNote(`Use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setNote("The password was not changed. Request a new link.");
    else setDone(true);
  }

  return (
    <AccountShell title="Choose a new password">
      {done ? (
        <>
          <p style={{ margin: 0 }}>Password changed.</p>
          <a href="/" style={{ color: "#58a6ff" }}>
            Continue
          </a>
        </>
      ) : ready === undefined ? (
        <p style={{ margin: 0 }}>Checking the link…</p>
      ) : !ready ? (
        <>
          <p style={{ margin: 0 }}>
            This link is not valid here. Open it in the browser you asked from, or
            request a new one.
          </p>
          <a href="/forgot" style={{ color: "#58a6ff" }}>
            Request a new link
          </a>
        </>
      ) : (
        <form onSubmit={(e) => void save(e)} style={{ display: "grid", gap: 10 }}>
          <input
            aria-label="New password"
            placeholder="New password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={input}
          />
          <button disabled={busy} style={button(!busy)}>
            Save password
          </button>
        </form>
      )}
      {note !== null && (
        <p role="status" style={{ margin: 0, fontSize: 13, color: "#d29922" }}>
          {note}
        </p>
      )}
    </AccountShell>
  );
}
