//! VaultDirectory over RPC via the SDK, with a short TTL cache so a burst of
//! events on one vault costs one RPC round trip, not one per event.

import { PublicKey, type Connection } from "@solana/web3.js";
import type { Vault, VetoAccounts } from "@veto/sdk";

import type { Address } from "../../domain/events.js";
import type { VaultSnapshot } from "../../domain/vault.js";
import type { VaultDirectory } from "../../ports/index.js";

export class RpcVaultDirectory implements VaultDirectory {
  private readonly cache = new Map<Address, { at: number; snap: VaultSnapshot }>();

  constructor(
    private readonly connection: Connection,
    private readonly accounts: VetoAccounts,
    private readonly ttlMs = 5_000,
    private readonly now: () => number = Date.now,
  ) {}

  async get(vault: Address): Promise<VaultSnapshot | null> {
    const hit = this.cache.get(vault);
    if (hit && this.now() - hit.at < this.ttlMs) return hit.snap;
    const v = await this.accounts.fetchVault(new PublicKey(vault));
    if (!v) return null;
    return this.store(await this.snapshot(v));
  }

  async listByGuardian(guardian: Address): Promise<VaultSnapshot[]> {
    const vaults = await this.accounts.listVaultsByGuardian(new PublicKey(guardian));
    return Promise.all(vaults.map(async (v) => this.store(await this.snapshot(v))));
  }

  async isRequestOpen(request: Address): Promise<boolean> {
    return (await this.accounts.fetchRequest(new PublicKey(request))) !== null;
  }

  invalidate(vault: Address): void {
    this.cache.delete(vault);
  }

  private store(snap: VaultSnapshot): VaultSnapshot {
    this.cache.set(snap.address, { at: this.now(), snap });
    return snap;
  }

  private async snapshot(v: Vault): Promise<VaultSnapshot> {
    const bal = await this.connection.getTokenAccountBalance(v.tokenAccount, "confirmed");
    return {
      address: v.address.toBase58(),
      owner: v.owner.toBase58(),
      guardian: v.guardian.toBase58(),
      watchtower: v.watchtower?.toBase58() ?? null,
      status: v.status,
      balance: BigInt(bal.value.amount),
      dailyLimit: v.policy.dailyLimit,
      mode: v.policy.mode,
    };
  }
}
