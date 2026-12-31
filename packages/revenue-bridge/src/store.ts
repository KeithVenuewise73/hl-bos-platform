// Writing a demo to disk (Node only; not part of the worker bundle). The files
// appear together or not at all, and an existing version is never rewritten.

import { access, mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/** False when this version was already there and was left as it is. */
export async function writeVersion(
  dir: string,
  files: Record<string, string>,
): Promise<boolean> {
  const there = await access(dir).then(
    () => true,
    () => false,
  );
  if (there) return false;
  const partial = `${dir}.partial`;
  // Left over from a run that stopped part way.
  await rm(partial, { recursive: true, force: true });
  await mkdir(partial, { recursive: true });
  for (const [name, text] of Object.entries(files))
    await writeFile(path.join(partial, name), text, { mode: 0o600 });
  await rename(partial, dir);
  return true;
}
