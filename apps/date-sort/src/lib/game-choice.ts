/**
 * What DateSort says when the website already has a game for a date under another name.
 * Pure, so it can be tested.
 */

export interface ChoiceGame {
  readonly name: string;
  readonly sport: string;
  readonly team: string | null;
  readonly photos: number;
  readonly clips: number;
  /** "HH:MM" (24 hours) of the first and last item taken, or null. */
  readonly firstAt?: string | null;
  readonly lastAt?: string | null;
}

const n = (x: number, w: string) =>
  `${x.toLocaleString("en-US")} ${w}${x === 1 ? "" : "s"}`;

/** "850 photos and 6 clips", "6 clips", or "nothing yet". */
export function holds(g: ChoiceGame): string {
  const parts = [
    g.photos > 0 ? n(g.photos, "photo") : "",
    g.clips > 0 ? n(g.clips, "clip") : "",
  ].filter((x) => x !== "");
  return parts.length === 0 ? "nothing yet" : parts.join(" and ");
}

/** "2:43 PM" from "14:43"; null when it is not a time. */
function clock(hhmm: string): { text: string; pm: boolean } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return null;
  const h = Number(m[1]);
  if (h > 23) return null;
  return { text: `${h % 12 === 0 ? 12 : h % 12}:${m[2]}`, pm: h >= 12 };
}

/** "2:43 to 3:25 PM", "11:50 AM to 1:10 PM", or "" when the game has no times. */
export function timeSpan(
  first: string | null | undefined,
  last: string | null | undefined,
): string {
  const a = first ? clock(first) : null;
  const b = last ? clock(last) : null;
  if (!a || !b) return "";
  const mer = (c: { pm: boolean }) => (c.pm ? "PM" : "AM");
  return a.pm === b.pm
    ? `${a.text} to ${b.text} ${mer(b)}`
    : `${a.text} ${mer(a)} to ${b.text} ${mer(b)}`;
}

/** One line for an existing game: name, then team, contents and when it was taken. */
export function gameLine(g: ChoiceGame): string {
  const span = timeSpan(g.firstAt, g.lastAt);
  return `${g.name}${g.team !== null ? ` (${g.team})` : ""} — ${holds(g)}${span === "" ? "" : `, taken ${span}`}`;
}

/** A reminder under the choices: a camera's clock can be set wrong. */
export const CLOCK_HINT =
  "A camera's clock can be set wrong (even 12 hours off), so compare the length of time and the order as well as the hour.";

/** The question above the choices. */
export function choiceQuestion(
  day: string,
  typed: string,
  games: readonly ChoiceGame[],
): string {
  return games.length === 1
    ? `The website already has a game on ${day}. Do these join it, or are they a different game called "${typed}"?`
    : `The website already has ${games.length} games on ${day}. Which one do these join, or are they a different game called "${typed}"?`;
}

/** When a folder's items were taken: "HH:MM" first and last, and whether the clock is trustworthy. */
export interface LocalSpan {
  readonly firstAt: string;
  readonly lastAt: string;
}

const minutes = (hhmm: string | null | undefined): number | null => {
  const m = hhmm ? /^(\d{1,2}):(\d{2})$/.exec(hhmm) : null;
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return Number(m[1]) * 60 + Number(m[2]);
};

/** How far outside a game's own first and last shot a file may still be taken and count as that game. */
export const MATCH_SLACK_MINUTES = 30;

/**
 * Which game do these files clearly belong to, going by WHEN they were taken? Returns that game
 * only when the files' times overlap exactly ONE of the website's games for the date (with a
 * little slack at each end). With no usable times, no overlap, or an overlap with two games (games
 * that run back to back or at once), it returns null and the person is asked instead: a wrong
 * guess is never made quietly between two possibilities.
 */
export function pickByTime<G extends ChoiceGame>(
  local: LocalSpan | null,
  games: readonly G[],
): G | null {
  const a = minutes(local?.firstAt);
  const b = minutes(local?.lastAt);
  if (a === null || b === null || b < a) return null;
  const hits = games.filter((g) => {
    const c = minutes(g.firstAt);
    const d = minutes(g.lastAt);
    if (c === null || d === null) return false;
    return a <= d + MATCH_SLACK_MINUTES && b >= c - MATCH_SLACK_MINUTES;
  });
  return hits.length === 1 ? hits[0]! : null;
}

/**
 * The span of a folder's items taken by a camera's own clock. Items dated only by the file's
 * modified time are not times of day anyone can trust, so if most of them are, no span is given.
 */
export function localSpan(
  items: readonly { takenAt: string | null; dateEstimated: boolean }[],
): LocalSpan | null {
  if (items.length === 0) return null;
  const real = items.filter((i) => !i.dateEstimated && i.takenAt !== null);
  if (real.length * 2 <= items.length) return null;
  const times = real
    .map((i) => /T(\d{2}:\d{2})/.exec(i.takenAt ?? "")?.[1] ?? null)
    .filter((t): t is string => t !== null)
    .sort();
  const first = times[0];
  const last = times[times.length - 1];
  return first !== undefined && last !== undefined
    ? { firstAt: first, lastAt: last }
    : null;
}

/** "Joined 2026-11-12 to West Seneca ... by the time the files were taken." */
export function autoJoinedLine(day: string, game: string): string {
  return `${day}: added to "${game}" because the times matched. Check it in the review and move anything that is wrong.`;
}
