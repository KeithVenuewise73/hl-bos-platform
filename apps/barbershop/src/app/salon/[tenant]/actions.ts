"use server";

import { revalidatePath } from "next/cache";
import { connect } from "@/lib/supabase";
import { call, cents, isDate, isId, isTime } from "@/lib/salon";
import type { Result } from "@/app/shop/[tenant]/actions";

/** Thin on purpose: the database checks the person and words its own refusals. */
type Client = Extract<
  Awaited<ReturnType<typeof connect>>,
  { connected: true }
>["client"];

async function run(
  tenantId: string,
  work: (c: Client) => Promise<string>,
): Promise<Result> {
  if (!isId(tenantId)) {
    return { ok: false, message: "That is not a salon this app recognises." };
  }
  const state = await connect();
  if (!state.connected) {
    return { ok: false, message: `${state.reason} Sign in again to continue.` };
  }
  try {
    const message = await work(state.client);
    revalidatePath(`/salon/${tenantId}`, "layout");
    return { ok: true, message };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

const text = (form: FormData, key: string): string => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};

const need = (ok: boolean, message: string): void => {
  if (!ok) throw new Error(message);
};

export async function book(
  tenantId: string,
  serviceId: string,
  stylistId: string,
  startsAt: string,
  name: string,
  phone: string,
  email: string,
): Promise<Result> {
  return run(tenantId, async (c) => {
    need(isId(serviceId) && isId(stylistId), "Choose a service and a stylist.");
    need(name.trim() !== "", "Enter the customer's name.");
    need(phone.trim() !== "" || email.trim() !== "", "Enter a phone number or email.");
    // No request key: the database recognises the identical booking on a retry.
    await call(c, "salon_book", {
      p_tenant: tenantId,
      p_service: serviceId,
      p_stylist: stylistId,
      p_starts_at: startsAt,
      p_customer_name: name.trim(),
      p_customer_phone: phone.trim() || null,
      p_customer_email: email.trim() || null,
    });
    return "Booked. No message was sent to the customer.";
  });
}

export async function move(
  tenantId: string,
  id: string,
  stylistId: string,
  date: string,
  time: string,
): Promise<Result> {
  return run(tenantId, async (c) => {
    need(isId(id) && isId(stylistId), "Choose a stylist.");
    need(isDate(date) && isTime(time), "Choose the new day and time.");
    const moved = await call<boolean>(c, "salon_move", {
      p_tenant: tenantId,
      p_appt: id,
      p_local_start: `${date}T${time}:00`,
      p_stylist: stylistId,
    });
    return moved
      ? `Moved to ${date} at ${time}. No message was sent to the customer.`
      : "It is already at that time.";
  });
}

export async function cancel(
  tenantId: string,
  id: string,
  reason: string,
): Promise<Result> {
  return run(tenantId, async (c) => {
    await call(c, "salon_cancel", {
      p_tenant: tenantId,
      p_appt: id,
      p_reason: reason.trim() || null,
    });
    return "Cancelled. No message was sent to the customer.";
  });
}

export async function complete(tenantId: string, id: string): Promise<Result> {
  return run(tenantId, async (c) => {
    await call(c, "salon_complete", { p_tenant: tenantId, p_appt: id });
    return "Marked done.";
  });
}

export async function configure(tenantId: string, form: FormData): Promise<Result> {
  return run(tenantId, async (c) => {
    await call(c, "salon_configure", {
      p_tenant: tenantId,
      p_display_name: text(form, "name").trim(),
      p_model: text(form, "model"),
      p_timezone: text(form, "timezone").trim(),
    });
    return "Saved.";
  });
}

export async function addService(tenantId: string, form: FormData): Promise<Result> {
  return run(tenantId, async (c) => {
    const price = cents(text(form, "price"));
    need(price !== null, "Enter the price in dollars, such as 45 or 45.50.");
    await call(c, "salon_add_service", {
      p_tenant: tenantId,
      p_name: text(form, "name"),
      p_minutes: Number(form.get("minutes")),
      p_price_cents: price,
    });
    return "Service added.";
  });
}

export async function addStylist(tenantId: string, form: FormData): Promise<Result> {
  return run(tenantId, async (c) => {
    const model = text(form, "model");
    const rent = cents(text(form, "rent") || "0");
    need(rent !== null, "Enter the chair rent in dollars.");
    await call(c, "salon_add_stylist", {
      p_tenant: tenantId,
      p_name: text(form, "name"),
      p_service_ids: form
        .getAll("service")
        .filter((v): v is string => typeof v === "string" && isId(v)),
      p_model: model,
      p_chair_rent_cents: rent,
    });
    return "Stylist added. Set their weekly hours below.";
  });
}

export async function setHours(tenantId: string, form: FormData): Promise<Result> {
  return run(tenantId, async (c) => {
    const stylist = text(form, "stylist");
    const start = text(form, "start");
    const end = text(form, "end");
    const days = form.getAll("day").map(Number);
    need(isId(stylist), "Choose a stylist.");
    need(
      days.length === 0 || (isTime(start) && isTime(end)),
      "Enter the start and end.",
    );
    await call(c, "salon_set_availability", {
      p_tenant: tenantId,
      p_stylist: stylist,
      p_windows: days.map((weekday) => ({ weekday, start, end })),
    });
    return days.length === 0 ? "No working days saved." : "Hours saved.";
  });
}

export async function linkLogin(tenantId: string, form: FormData): Promise<Result> {
  return run(tenantId, async (c) => {
    const stylist = text(form, "stylist");
    const membership = text(form, "membership");
    need(isId(stylist) && isId(membership), "Choose a staff login.");
    await call(c, "salon_link_stylist_login", {
      p_tenant: tenantId,
      p_stylist: stylist,
      p_membership: membership,
    });
    return "Login linked. No invitation or message was sent.";
  });
}

export async function unlinkLogin(tenantId: string, form: FormData): Promise<Result> {
  return run(tenantId, async (c) => {
    const stylist = text(form, "stylist");
    need(isId(stylist), "Choose a stylist.");
    await call(c, "salon_unlink_stylist_login", {
      p_tenant: tenantId,
      p_stylist: stylist,
    });
    return "Login unlinked. Appointments are unchanged.";
  });
}

/** The token is handed back to this screen once and is never stored or sent. */
export async function inviteStaff(
  tenantId: string,
  email: string,
): Promise<Result & { token?: string }> {
  let token: string | undefined;
  const result = await run(tenantId, async (c) => {
    need(email.trim() !== "", "Enter the person's email address.");
    const made = await call<{ email: string; token: string }>(c, "salon_invite_staff", {
      p_tenant: tenantId,
      p_email: email.trim(),
    });
    token = made.token;
    return `Link made for ${made.email}. Nothing was sent: give it to them yourself.`;
  });
  return token === undefined ? result : { ...result, token };
}

export async function withdrawInvitation(
  tenantId: string,
  form: FormData,
): Promise<Result> {
  return run(tenantId, async (c) => {
    const id = text(form, "invitation");
    need(isId(id), "Choose an invitation.");
    const done = await call<boolean>(c, "salon_revoke_invitation", {
      p_tenant: tenantId,
      p_invitation: id,
    });
    return done
      ? "Withdrawn. That link no longer works."
      : "It was already used or gone.";
  });
}
