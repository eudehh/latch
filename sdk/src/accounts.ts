//! Read side. Lists use server-side `memcmp` filters so the RPC returns only
//! matching accounts — cost scales with results, not with total program usage.

import type { Commitment, PublicKey } from "@solana/web3.js";

import { decodeRequest, decodeVault } from "./codec.js";
import { OFFSETS } from "./constants.js";
import { findVaultPda } from "./pda.js";
import type { VetoProgram } from "./program.js";
import type { Vault, WithdrawalRequest } from "./types.js";

export class VetoAccounts {
  constructor(
    private readonly program: VetoProgram,
    private readonly commitment: Commitment = "confirmed",
  ) {}

  async fetchVault(address: PublicKey): Promise<Vault | null> {
    const raw = await this.program.account.vault.fetchNullable(address, this.commitment);
    return raw ? decodeVault(address, raw) : null;
  }

  fetchVaultFor(owner: PublicKey, mint: PublicKey): Promise<Vault | null> {
    return this.fetchVault(findVaultPda(owner, mint));
  }

  async fetchRequest(address: PublicKey): Promise<WithdrawalRequest | null> {
    const raw = await this.program.account.withdrawalRequest.fetchNullable(address, this.commitment);
    return raw ? decodeRequest(address, raw) : null;
  }

  /** All open request accounts of a vault (including stale ones awaiting cleanup). */
  async listRequests(vault: PublicKey): Promise<WithdrawalRequest[]> {
    const rows = await this.program.account.withdrawalRequest.all([
      { memcmp: { offset: OFFSETS.requestVault, bytes: vault.toBase58() } },
    ]);
    return rows
      .map((r) => decodeRequest(r.publicKey, r.account))
      .sort((a, b) => (a.nonce < b.nonce ? -1 : 1));
  }

  async listVaultsByOwner(owner: PublicKey): Promise<Vault[]> {
    const rows = await this.program.account.vault.all([
      { memcmp: { offset: OFFSETS.vaultOwner, bytes: owner.toBase58() } },
    ]);
    return rows.map((r) => decodeVault(r.publicKey, r.account));
  }

  /** "One guardian, many wallets": every vault a guardian protects. */
  async listVaultsByGuardian(guardian: PublicKey): Promise<Vault[]> {
    const rows = await this.program.account.vault.all([
      { memcmp: { offset: OFFSETS.vaultGuardian, bytes: guardian.toBase58() } },
    ]);
    return rows.map((r) => decodeVault(r.publicKey, r.account));
  }
}
