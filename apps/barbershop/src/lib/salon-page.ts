import "server-only";
import { connect } from "@/lib/supabase";
import { call, type Salon } from "@/lib/salon";

/** The signed-in person's salon, or the plain reason there is nothing to show. */
export async function openSalon(tenantId: string) {
  const state = await connect();
  if (!state.connected) return { ok: false as const, reason: state.reason };
  try {
    const salons = await call<Salon[]>(state.client, "salon_my_salons");
    const salon = salons.find((s) => s.tenantId === tenantId);
    return salon === undefined
      ? { ok: false as const, reason: "This account is not a member of that salon." }
      : { ok: true as const, client: state.client, salon };
  } catch (e) {
    return { ok: false as const, reason: (e as Error).message };
  }
}
