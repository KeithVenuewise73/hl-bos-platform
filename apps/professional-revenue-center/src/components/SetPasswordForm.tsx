"use client";
import { useActionState } from "react";
import { acceptInviteAction } from "@/lib/actions.ts";
export function SetPasswordForm({ token }: { token: string }) {
  const [s, act, pending] = useActionState(
    acceptInviteAction.bind(null, token),
    undefined,
  );
  return (
    <form action={act} className="form">
      <label>
        New password (12+ characters)
        <input
          name="password"
          type="password"
          minLength={12}
          autoComplete="new-password"
          required
        />
      </label>
      <label>
        Confirm password
        <input
          name="confirm"
          type="password"
          minLength={12}
          autoComplete="new-password"
          required
        />
      </label>
      {s?.error ? (
        <p className="notice err" role="alert">
          {s.error}
        </p>
      ) : null}
      <button className="btn" disabled={pending}>
        Set password
      </button>
    </form>
  );
}
