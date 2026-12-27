import { resolve } from "node:path";
import { mkdirSync } from "node:fs";

export function localDatabaseUrl() {
  const path = resolve(process.env.PRASHNA_DATA_DIR || ".local");
  mkdirSync(path, { recursive: true, mode: 0o700 });
  return "file:" + resolve(path, "prashna.sqlite");
}
