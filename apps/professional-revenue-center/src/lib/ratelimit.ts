const hits = new Map<string, number[]>();
/** Sliding-window limiter, per process. Returns true if the call is allowed. */
export function allow(
  key: string,
  limit = 60,
  windowMs = 60_000,
  now = Date.now(),
): boolean {
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    hits.set(key, arr);
    return false;
  }
  arr.push(now);
  hits.set(key, arr);
  return true;
}
