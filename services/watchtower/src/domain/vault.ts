import type { Address } from "./events.js";

/** What the rules need to know about a vault at evaluation time. */
export interface VaultSnapshot {
  address: Address;
  owner: Address;
  guardian: Address;
  watchtower: Address | null;
  status: "active" | "frozen";
  /** Current token balance of the vault (base units). */
  balance: bigint;
  dailyLimit: bigint;
  mode: "standard" | "strict";
}

/** Recent activity the stateful rules look at. Implemented by an ActivityStore. */
export interface ActivityView {
  /** Number of requests on this vault at or after `sinceMs`. */
  recentRequestsOnVault(vault: Address, sinceMs: number): number;
  /** Distinct vaults of this guardian with a request within the window. */
  vaultsWithRecentRequests(guardian: Address, sinceMs: number): number;
}
