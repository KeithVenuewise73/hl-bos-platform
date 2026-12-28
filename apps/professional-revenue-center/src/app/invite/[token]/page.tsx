import { inspectInvitation } from "@/lib/auth.ts";
import { ensureBootstrapInvitation } from "@/lib/bootstrap.ts";
import { SetPasswordForm } from "@/components/SetPasswordForm.tsx";
import { dbConfigured } from "@/lib/db.ts";

export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (dbConfigured()) await ensureBootstrapInvitation(token);
  const inv = dbConfigured() ? await inspectInvitation(token) : null;
  if (!inv)
    return (
      <div className="auth">
        <h1>Link not valid</h1>
        <p>This link is invalid, expired or already used. Ask for a new one.</p>
      </div>
    );
  return (
    <div className="auth">
      <h1>{inv.kind === "invite" ? "Welcome" : "Reset your password"}</h1>
      <p className="muted">{inv.email}</p>
      <SetPasswordForm token={token} />
    </div>
  );
}
