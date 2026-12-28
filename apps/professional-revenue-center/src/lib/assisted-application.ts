/** Assisted applications only: no external submission or personal data transfer. */
export const PREPARABLE_STAGES = [
  "discovered",
  "under_review",
  "qualified",
  "interested",
] as const;

export function applicationLink(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function applicationDraft(
  opportunity: { title: string; employer: string },
  profile: { headline?: string | null; summary?: string | null },
  name: string,
): string {
  const experience = [profile.headline?.trim(), profile.summary?.trim()]
    .filter(Boolean)
    .join("\n\n");
  if (!experience) return "";
  return [
    `Dear ${opportunity.employer} team,`,
    `I am interested in the ${opportunity.title} opportunity. My professional background includes the following:`,
    experience,
    "I would welcome the opportunity to discuss how my experience could support your team.",
    `Thank you for your consideration.\n${name}`,
  ].join("\n\n");
}
