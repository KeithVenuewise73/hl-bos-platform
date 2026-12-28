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
