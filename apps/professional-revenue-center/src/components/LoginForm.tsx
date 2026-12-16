"use client";
import { useActionState } from "react";
import { loginAction } from "@/lib/actions.ts";
export function LoginForm() {
  const [s, act, pending] = useActionState(loginAction, undefined);
  return (
    <form action={act} className="form">
      <label>
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={s?.email ?? ""}
        />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      {s?.error ? (
        <p className="notice err" role="alert">
          {s.error}
        </p>
      ) : null}
      <button className="btn" disabled={pending}>
        Sign in
      </button>
      <p className="muted">Forgot your password? Ask Keith for a reset link.</p>
    </form>
  );
}
