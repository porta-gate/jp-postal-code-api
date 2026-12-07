import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ApiResource } from "./types.ts";

export const META_FILE = "meta.json";

export interface WriteResult {
  written: number;
  unchanged: number;
  deleted: number;
}

function readIfExists(path: string): string | null {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

/**
 * Writes `{dir}/{postalCode}.json` for every resource and removes JSON files of postal codes that
 * no longer exist. Files whose content did not change are left untouched, so their modification
 * time is kept and `aws s3 sync` only uploads what changed when `dir` is restored from a cache.
 */
export function writeResources(
  dir: string,
  resources: ReadonlyMap<string, ApiResource>,
  meta: unknown,
): WriteResult {
  mkdirSync(dir, { recursive: true });
  let written = 0;
  let unchanged = 0;

  const files = new Map<string, string>();
  for (const [postalCode, resource] of resources) {
    files.set(`${postalCode}.json`, JSON.stringify(resource));
  }
  files.set(META_FILE, `${JSON.stringify(meta, null, 2)}\n`);

  for (const [name, content] of files) {
    const path = join(dir, name);
    if (readIfExists(path) === content) {
      unchanged++;
      continue;
    }
    writeFileSync(path, content);
    written++;
  }

  let deleted = 0;
  for (const name of readdirSync(dir)) {
    if (name.endsWith(".json") && !files.has(name)) {
      unlinkSync(join(dir, name));
      deleted++;
    }
  }

  return { written, unchanged, deleted };
}
