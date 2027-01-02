import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * SalonOS, as the signed-in person. Everything goes through the public.salon_*
 * functions (migration 0081); the database decides what each person may do.
 */

export interface Salon {
  tenantId: string;
  name: string;
  configured: boolean;
  model: "employee" | "chair_rental" | "mixed";
  timezone: string;
  booking: boolean;
  /** Notices are queued for this salon. No provider is connected, so none is sent. */
  notices: boolean;
  can: { setup: boolean; catalog: boolean; book: boolean };
}

export interface Board {
  services: { id: string; name: string; minutes: number; priceCents: number }[];
  stylists: {
    id: string;
    name: string;
    serviceIds: string[];
    hours: { weekday: number; start: string; end: string }[];
  }[];
}

/** A staff member who can be tied to a stylist. Owners and admins only. */
export interface StaffLogin {
  membershipId: string;
  email: string | null;
  stylistId: string | null;
  /** False once the person is no longer active staff; the link can still be removed. */
  eligible: boolean;
}

export interface Invitation {
  id: string;
  email: string;
  expiresAt: string;
  expired: boolean;
}

export interface Day {
  date: string;
  appointments: {
    id: string;
    time: string;
    status: "booked" | "cancelled" | "completed" | "no_show";
    customer: string;
    service: string;
    serviceId: string;
    stylist: string;
    stylistId: string;
    reason: string | null;
  }[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isId = (v: string): boolean => UUID.test(v);
export const isDate = (v: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(v);
export const isTime = (v: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/** A price typed as dollars, in cents. Null when it is not a price. */
export function cents(text: string): number | null {
  const m = /^\s*\$?(\d{1,6})(?:\.(\d{1,2}))?\s*$/.exec(text);
  return m ? Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0")) : null;
}

export const dollars = (c: number): string => `$${(c / 100).toFixed(2)}`;

/** A free time as the salon's own clock reads it. */
export function salonTime(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

export async function call<T>(
  client: SupabaseClient,
  fn: `salon_${string}`,
  args: Record<string, unknown> = {},
): Promise<T> {
  const res = (await client.rpc(fn, args)) as {
    data: unknown;
    error: { message: string } | null;
  };
  if (res.error !== null) throw new Error(res.error.message);
  return res.data as T;
}
