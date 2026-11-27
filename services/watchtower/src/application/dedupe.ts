//! Bounded "seen" set. The same event can arrive from the live stream AND a
//! reconciliation backfill; it must be acted on exactly once. Insertion-ordered
//! Map = O(1) LRU eviction, fixed memory.

export class Deduper {
  private readonly seen = new Map<string, true>();

  constructor(private readonly capacity = 100_000) {}

  /** Returns true the first time an id is seen, false afterwards. */
  firstSeen(id: string): boolean {
    if (this.seen.has(id)) return false;
    this.seen.set(id, true);
    if (this.seen.size > this.capacity) {
      const oldest = this.seen.keys().next().value;
      if (oldest !== undefined) this.seen.delete(oldest);
    }
    return true;
  }

  get size(): number {
    return this.seen.size;
  }
}
