"use client";
import { useActionState } from "react";
import { issueCredentialAction, type CredState } from "@/lib/actions.ts";

export function CredentialForm() {
  const [s, act, pending] = useActionState<CredState, FormData>(
    issueCredentialAction,
    {},
  );
  return (
    <form action={act} className="card form">
      <label>
        Label
        <input name="label" defaultValue="ChatGPT discovery" />
      </label>
      <label>
        Valid for (days)
        <input name="days" type="number" min="1" max="365" defaultValue="90" />
      </label>
      <label className="check">
        <input type="checkbox" name="read" /> Also allow reading batch results
      </label>
      <button className="btn" disabled={pending}>
        Issue credential
      </button>
      {s.error ? <p className="notice err">{s.error}</p> : null}
      {s.token ? (
        <div className="notice ok">
          <b>Copy this now — it will not be shown again.</b>
          <code className="token" data-testid="new-credential">
            {s.token}
          </code>
          Expires {s.expiresAt?.slice(0, 10)}.
        </div>
      ) : null}
    </form>
  );
}
