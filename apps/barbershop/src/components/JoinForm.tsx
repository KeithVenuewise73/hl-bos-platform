"use client";

import { useEffect, useState } from "react";
import { browserSupabase } from "@/lib/browser";
import { inviteToken, MIN_PASSWORD } from "@/lib/account";
import { AccountShell } from "./AccountShell";
import { button, input } from "./ui";

const KEY = "salon-invite";

export function JoinForm() {
  const [token, setToken] = useState<string | null>(null);
  const [who, setWho] = useState<string | null | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Keep it for this tab only, and take it out of the address bar: an email
    // confirmation or a reload must not lose it.
    const fromLink = inviteToken(window.location.hash);
    if (fromLink !== null) {
      window.sessionStorage.setItem(KEY, fromLink);
      window.history.replaceState(null, "", window.location.pathname);
    }
    setToken(fromLink ?? window.sessionStorage.getItem(KEY));
    const supabase = browserSupabase();
    if (supabase === null) {
      setWho(null);
      return;
    }
    void supabase.auth.getUser().then(({ data }) => setWho(data.user?.email ?? null));
  }, []);

  async function work(
    does: (s: NonNullable<ReturnType<typeof browserSupabase>>) => Promise<void>,
  ) {
    const supabase = browserSupabase();
    if (supabase === null) {
      setNote("This installation is not pointed at a database yet.");
      return;
    }
    setBusy(true);
    setNote(null);
    await does(supabase);
    setBusy(false);
  }

  const signIn = () =>
    work(async (s) => {
      const { data, error } = await s.auth.signInWithPassword({ email, password });
      if (error) setNote("That email and password did not match an account.");
      else setWho(data.user.email ?? email);
    });

  const create = () =>
    work(async (s) => {
      if (password.length < MIN_PASSWORD) {
        setNote(`Use at least ${MIN_PASSWORD} characters for a new password.`);
        return;
      }
      const { data, error } = await s.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/join` },
      });
      if (error) setNote("That account could not be created. Try signing in.");
      else if (data.session) setWho(data.user?.email ?? email);
      else
        setNote(
          "Account requested. If your email must be confirmed, confirm it, then open the invitation link again.",
        );
    });

  const accept = () =>
    work(async (s) => {
      const { error } = await s.rpc("salon_accept_invitation", { p_token: token });
      if (error) {
        setNote(
          "This link could not be used. It may be used, withdrawn, expired or made for a different email.",
        );
        return;
      }
      window.sessionStorage.removeItem(KEY);
      setJoined(true);
    });

  const signOut = () =>
    work(async (s) => {
      await s.auth.signOut();
      setWho(null);
    });

  const say = note !== null && (
    <p role="status" style={{ margin: 0, fontSize: 13, color: "#d29922" }}>
      {note}
    </p>
  );

  if (who === undefined) return <AccountShell title="Join the team">…</AccountShell>;
  if (joined)
    return (
      <AccountShell title="You have joined">
        <p style={{ margin: 0 }}>
          Barbershop staff can open their shop now. Salon stylists also need the owner
          to link their login to their stylist name.
        </p>
        <a href="/" style={{ color: "#58a6ff" }}>
          Open BarberOS
        </a>
        <a href="/salon" style={{ color: "#58a6ff" }}>
          Open SalonOS
        </a>
      </AccountShell>
    );
  if (token === null)
    return (
      <AccountShell title="Join the team">
        <p style={{ margin: 0 }}>
          Open the invitation link your shop or salon gave you. This page has none.
        </p>
      </AccountShell>
    );
  if (who !== null)
    return (
      <AccountShell title="Join the team">
        <p style={{ margin: 0 }}>Signed in as {who}.</p>
        <button
          disabled={busy}
          style={button(!busy)}
          onClick={() => void accept()}
          type="button"
        >
          Accept invitation
        </button>
        <button
          disabled={busy}
          style={button(!busy, "#0d1117")}
          onClick={() => void signOut()}
          type="button"
        >
          Use a different account
        </button>
        {say}
      </AccountShell>
    );
  return (
    <AccountShell title="Join the team">
      <p style={{ margin: 0, fontSize: 13, color: "#8b949e" }}>
        Use the email address the invitation was made for.
      </p>
      <input
        aria-label="Email"
        placeholder="Email"
        type="email"
        autoComplete="username"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={input}
      />
      <input
        aria-label="Password"
        placeholder="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        style={input}
      />
      <button
        disabled={busy}
        style={button(!busy)}
        onClick={() => void signIn()}
        type="button"
      >
        Sign in
      </button>
      <button
        disabled={busy}
        style={button(!busy, "#0d1117")}
        onClick={() => void create()}
        type="button"
      >
        Create an account
      </button>
      <a href="/forgot" style={{ color: "#58a6ff", fontSize: 13 }}>
        Forgot your password?
      </a>
      {say}
    </AccountShell>
  );
}
