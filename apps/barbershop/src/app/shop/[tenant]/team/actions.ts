"use server";

import { revalidatePath } from "next/cache";
import { connect } from "@/lib/supabase";
import type { Result } from "@/app/shop/[tenant]/actions";

/** Staff invitations for a shop. The database decides who may; nothing is sent. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The token is handed back to this screen once and is never stored or sent. */
export async function inviteBarber(
  tenantId: string,
  email: string,
): Promise<Result & { token?: string }> {
  if (!UUID.test(tenantId)) {
    return { ok: false, message: "That is not a shop this app recognises." };
  }
  if (email.trim() === "") {
    return { ok: false, message: "Enter the person's email address." };
  }
  const state = await connect();
  if (!state.connected) {
    return { ok: false, message: `${state.reason} Sign in again to continue.` };
  }
  const { data, error } = (await state.client.rpc("barberos_invite_staff", {
    p_tenant: tenantId,
    p_email: email.trim(),
  })) as {
    data: { email: string; token: string } | null;
    error: { message: string } | null;
  };
  if (error || data === null) {
    return { ok: false, message: error?.message ?? "No link was made." };
  }
  const made = data;
  revalidatePath(`/shop/${tenantId}/team`);
  return {
    ok: true,
    message: `Link made for ${made.email}. Nothing was sent: give it to them yourself.`,
    token: made.token,
  };
}

export async function withdrawBarberInvitation(
  tenantId: string,
  form: FormData,
): Promise<Result> {
  const value = form.get("invitation");
  const id = typeof value === "string" ? value : "";
  if (!UUID.test(tenantId) || !UUID.test(id)) {
    return { ok: false, message: "Choose an invitation." };
  }
  const state = await connect();
  if (!state.connected) {
    return { ok: false, message: `${state.reason} Sign in again to continue.` };
  }
  const { data, error } = (await state.client.rpc("barberos_revoke_invitation", {
    p_tenant: tenantId,
    p_invitation: id,
  })) as { data: boolean | null; error: { message: string } | null };
  if (error) return { ok: false, message: error.message };
  revalidatePath(`/shop/${tenantId}/team`);
  return {
    ok: true,
    message: data
      ? "Withdrawn. That link no longer works."
      : "It was already used or gone.",
  };
}
