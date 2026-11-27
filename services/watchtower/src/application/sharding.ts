//! Horizontal scaling: run N Watchtower instances, each owning a shard.
//! The shard key is the GUARDIAN, not the vault, so every vault of one guardian
//! lands on the same instance and the cross-vault rule sees all of them.

export interface Shard {
  index: number;
  count: number;
}

export const SINGLE_SHARD: Shard = { index: 0, count: 1 };

/** FNV-1a 32-bit: fast, stable across processes and languages. */
export function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function ownsKey(shard: Shard, key: string): boolean {
  return shard.count <= 1 || fnv1a(key) % shard.count === shard.index;
}

export function parseShard(raw: string | undefined): Shard {
  if (!raw) return SINGLE_SHARD;
  const m = /^(\d+)\/(\d+)$/.exec(raw.trim());
  if (!m) throw new Error(`invalid shard "${raw}", expected "index/count" like "0/4"`);
  const index = Number(m[1]);
  const count = Number(m[2]);
  if (count < 1 || index >= count) throw new Error(`invalid shard "${raw}": need 0 <= index < count`);
  return { index, count };
}
