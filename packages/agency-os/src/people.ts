import type { Ctx } from "./import.ts";
import type { AgencyState, Contact } from "./types.ts";

export type RoleClass = "economic" | "operational" | "filing" | "other";

export interface RankedContact {
  contact: Contact;
  roleClass: RoleClass;
  /** Higher is a better first contact. */
  rank: number;
  note: string;
}

const ECONOMIC =
  /\b(owner|founder|president|ceo|chief executive|principal|partner|coo|chief operating|general manager)\b/i;
const OPERATIONAL =
  /\b(vp|vice president|director|head|manager)\b.*\b(operations|transportation|logistics|fleet|warehouse|distribution|supply|safety|dispatch)\b|\b(fleet|transportation|warehouse|distribution|plant|dispatch|safety) (manager|director|supervisor)\b/i;

export function classifyRole(title: string | undefined): RoleClass {
  if (!title) return "other";
  if (/company officer/i.test(title)) return "filing";
  if (ECONOMIC.test(title)) return "economic";
  if (OPERATIONAL.test(title)) return "operational";
  return "other";
}

/**
 * Order a company's contacts for a first approach. Economic buyers first, then operational buyers, then a name taken
 * only from a public filing, then anyone else. A role is only treated as established when a person confirmed it from a
 * public source; the rest are marked as unconfirmed.
 */
export function rankContacts(contacts: Contact[]): RankedContact[] {
  const base: Record<RoleClass, number> = {
    economic: 40,
    operational: 30,
    filing: 20,
    other: 10,
  };
  return contacts
    .map((contact) => {
      const roleClass = classifyRole(contact.roleTitle);
      const rank =
        base[roleClass] +
        (contact.roleVerified ? 5 : 0) +
        (contact.email ? 3 : 0) +
        (contact.fullName ? 2 : 0);
      const note =
        roleClass === "filing"
          ? "Named as an officer in a public filing; the actual role is unconfirmed."
          : contact.roleTitle
            ? contact.roleVerified
              ? "Role confirmed from a public source."
              : "Role not yet confirmed from a public source."
            : "No role recorded.";
      return { contact, roleClass, rank, note };
    })
    .sort((a, b) => b.rank - a.rank);
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Add a public business contact. A source label is required, and a source link is kept when there is one. */
export function addContact(
  s: AgencyState,
  a: {
    companyId: string;
    fullName?: string;
    roleTitle?: string;
    email?: string;
    source: string;
    sourceUrl?: string;
  },
  c: Ctx,
): string {
  if (!s.companies.some((x) => x.id === a.companyId))
    throw new Error("That company does not exist.");
  if (!a.source.trim()) throw new Error("Say where this contact came from.");
  if (!a.fullName?.trim() && !a.email?.trim())
    throw new Error("A contact needs a name or an email address.");
  const email = a.email?.trim().toLowerCase();
  if (email && !EMAIL.test(email))
    throw new Error("That is not a valid email address.");
  if (a.sourceUrl && !/^https:\/\//.test(a.sourceUrl))
    throw new Error("The source link must start with https://.");
  if (email && s.suppressions.some((x) => x.email === email))
    throw new Error("That address is on the do-not-contact list.");
  if (email && s.contacts.some((x) => x.companyId === a.companyId && x.email === email))
    throw new Error("That contact is already on file.");
  const ct: Contact = {
    id: c.newId(),
    companyId: a.companyId,
    ...(a.fullName?.trim() ? { fullName: a.fullName.trim().slice(0, 120) } : {}),
    ...(a.roleTitle?.trim() ? { roleTitle: a.roleTitle.trim().slice(0, 120) } : {}),
    ...(email ? { email } : {}),
    source: a.sourceUrl
      ? `${a.source.trim().slice(0, 60)} (${a.sourceUrl})`
      : a.source.trim().slice(0, 60),
  };
  s.contacts.push(ct);
  s.events.push({
    at: c.now().toISOString(),
    actor: c.actor,
    type: "contact_added",
    refId: ct.id,
    detail: ct.source ?? "",
  });
  return ct.id;
}

/** A person confirms a contact's role from a public page. */
export function verifyContactRole(
  s: AgencyState,
  contactId: string,
  sourceUrl: string,
  c: Ctx,
): void {
  const ct = s.contacts.find((x) => x.id === contactId);
  if (!ct) throw new Error("That contact does not exist.");
  if (!ct.roleTitle) throw new Error("There is no role to confirm.");
  if (!/^https:\/\//.test(sourceUrl))
    throw new Error("A confirmed role needs a source link (https://…).");
  ct.roleVerified = true;
  ct.source =
    `${(ct.source ?? "").replace(/ \(role confirmed:.*\)$/, "")} (role confirmed: ${sourceUrl})`.trim();
  s.events.push({
    at: c.now().toISOString(),
    actor: c.actor,
    type: "contact_role_verified",
    refId: ct.id,
  });
}
