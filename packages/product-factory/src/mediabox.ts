/**
 * Replace the MediaBox of a single-page PDF without moving any byte, so the
 * cross-reference table stays valid. Sizes are in points.
 */
export function setMediaBox(
  pdf: Uint8Array,
  size: { width: number; height: number },
): Uint8Array {
  const out = Buffer.from(pdf);
  const found = /\/MediaBox \[0 0 [\d.]+ [\d.]+\]/.exec(out.toString("latin1"));
  if (!found) throw new Error("no MediaBox found");
  const box = `/MediaBox [0 0 ${+size.width.toFixed(2)} ${+size.height.toFixed(2)}`;
  const length = found[0].length;
  if (box.length + 1 > length) throw new Error("replacement MediaBox is too long");
  out.write(`${box.padEnd(length - 1)}]`, found.index, "latin1");
  return out;
}
