import { connect } from "@/lib/supabase";
import type { Invitation } from "@/lib/salon";
import { Card, Empty } from "@/components/ui";
import { InviteForm } from "@/components/InviteForm";
import { ActionForm } from "@/components/SalonScreens";
import { inviteBarber, withdrawBarberInvitation } from "./actions";

export const dynamic = "force-dynamic";

export default async function TeamPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;

  const state = await connect();
  let invitations: Invitation[] = [];
  let problem: string | null = state.connected ? null : state.reason;
  if (state.connected) {
    // The database refuses anyone who may not invite, so no second check here.
    const { data, error } = (await state.client.rpc("barberos_staff_invitations", {
      p_tenant: tenant,
    })) as { data: Invitation[] | null; error: { message: string } | null };
    if (error) problem = error.message;
    else invitations = data ?? [];
  }

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "36px 24px 64px" }}>
      <p style={{ margin: "0 0 4px", fontSize: 13 }}>
        <a href={`/shop/${tenant}`} style={{ color: "#58a6ff" }}>
          ← Your shop
        </a>
      </p>
      <h1 style={{ fontSize: 20, margin: "0 0 20px" }}>Team</h1>
      <Card
        title="Invite staff"
        sub="Makes a one-time link for you to hand over. No email or text is sent."
      >
        {problem !== null ? (
          <Empty>{problem}</Empty>
        ) : (
          <>
            <InviteForm invite={inviteBarber.bind(null, tenant)} />
            {invitations.map((i) => (
              <div
                key={i.id}
                data-invitation={i.email}
                style={{ borderTop: "1px solid #21262d", padding: "10px 0" }}
              >
                <p style={{ margin: "0 0 8px", fontSize: 14 }}>
                  {i.email}:{" "}
                  {i.expired
                    ? "expired"
                    : `waiting, expires ${i.expiresAt.slice(0, 10)}`}
                </p>
                <ActionForm
                  action={withdrawBarberInvitation.bind(null, tenant)}
                  submit="Withdraw"
                >
                  <input type="hidden" name="invitation" value={i.id} />
                </ActionForm>
              </div>
            ))}
          </>
        )}
      </Card>
    </main>
  );
}
