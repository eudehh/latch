import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import type { CheckpointStore, Cursor } from "../../ports/index.js";

export class InMemoryCheckpointStore implements CheckpointStore {
  private cursor: Cursor | null = null;
  async load() {
    return this.cursor;
  }
  async save(cursor: Cursor) {
    this.cursor = cursor;
  }
}

/**
 * Persists only a public transaction signature + slot (nothing sensitive).
 * Atomic write (tmp + rename) so a crash can't leave a corrupt checkpoint.
 */
export class FileCheckpointStore implements CheckpointStore {
  constructor(private readonly path: string) {}

  async load(): Promise<Cursor | null> {
    try {
      const c = JSON.parse(await readFile(this.path, "utf8")) as Cursor;
      return typeof c.signature === "string" && typeof c.slot === "number" ? c : null;
    } catch {
      return null;
    }
  }

  async save(cursor: Cursor): Promise<void> {
    await mkdir(dirname(this.path), { recursive: true });
    const tmp = `${this.path}.tmp`;
    await writeFile(tmp, JSON.stringify(cursor));
    await rename(tmp, this.path);
  }
}
