//! In-memory ActivityStore. Fine for one instance per shard (sharding by
//! guardian keeps all related activity on one instance). A Redis adapter would
//! implement the same port for shared or persistent state.

import type { Address } from "../../domain/events.js";
import type { ActivityStore } from "../../ports/index.js";

export class InMemoryActivityStore implements ActivityStore {
  private readonly byVault = new Map<Address, number[]>();
  /** guardian -> (vault -> last request time) */
  private readonly byGuardian = new Map<Address, Map<Address, number>>();

  recordRequest(vault: Address, guardian: Address, atMs: number): void {
    const xs = this.byVault.get(vault) ?? [];
    xs.push(atMs);
    this.byVault.set(vault, xs);

    const g = this.byGuardian.get(guardian) ?? new Map<Address, number>();
    g.set(vault, Math.max(atMs, g.get(vault) ?? 0));
    this.byGuardian.set(guardian, g);
  }

  recentRequestsOnVault(vault: Address, sinceMs: number): number {
    return (this.byVault.get(vault) ?? []).filter((t) => t >= sinceMs).length;
  }

  vaultsWithRecentRequests(guardian: Address, sinceMs: number): number {
    let n = 0;
    for (const t of this.byGuardian.get(guardian)?.values() ?? []) if (t >= sinceMs) n++;
    return n;
  }

  prune(beforeMs: number): void {
    for (const [vault, xs] of this.byVault) {
      const kept = xs.filter((t) => t >= beforeMs);
      if (kept.length) this.byVault.set(vault, kept);
      else this.byVault.delete(vault);
    }
    for (const [guardian, vaults] of this.byGuardian) {
      for (const [vault, t] of vaults) if (t < beforeMs) vaults.delete(vault);
      if (vaults.size === 0) this.byGuardian.delete(guardian);
    }
  }
}
