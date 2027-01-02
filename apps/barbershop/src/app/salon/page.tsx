import { connect } from "@/lib/supabase";
import { call, type Salon } from "@/lib/salon";
import { Card, Empty } from "@/components/ui";
import { SalonShell } from "@/components/SalonShell";

export const dynamic = "force-dynamic";

export default async function Salons() {
  const state = await connect();
  let salons: Salon[] = [];
  let problem = state.connected ? null : state.reason;
  if (state.connected) {
    try {
      salons = await call<Salon[]>(state.client, "salon_my_salons");
    } catch (e) {
      // A failed read and "no salon" are different answers.
      problem = (e as Error).message;
    }
  }
  return (
    <SalonShell title="Your salons">
      {problem !== null ? (
        <Card title="Could not load your salons">
          <Empty>{problem}</Empty>
        </Card>
      ) : salons.length === 0 ? (
        <Card title="No salon is set up for this account">
          <Empty>Whoever set up your salon can add you to it.</Empty>
        </Card>
      ) : (
        salons.map((s) => (
          <Card key={s.tenantId} title={s.name}>
            <a href={`/salon/${s.tenantId}`} style={{ color: "#58a6ff" }}>
              Open the appointment book
            </a>
          </Card>
        ))
      )}
    </SalonShell>
  );
}
