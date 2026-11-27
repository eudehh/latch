//! Pure instruction builders. No wallet, no sending — each returns a
//! `TransactionInstruction` the caller composes, signs and sends however it
//! wants (wallet-adapter, multisig, the Watchtower's restricted key...).

import { SystemProgram, type PublicKey, type TransactionInstruction } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";

import { encodePolicy, toBN } from "./codec.js";
import { findRequestPda, findVaultPda, findVaultTokensPda } from "./pda.js";
import type { VetoProgram } from "./program.js";
import type { CreateVaultParams, Policy, Vault, WithdrawalRequest } from "./types.js";

/** The minimum a builder needs to know about a vault (a fetched `Vault` satisfies it). */
export type VaultRef = Pick<Vault, "address" | "owner" | "mint" | "tokenAccount">;

/** Builds a `VaultRef` offline from owner + mint (PDAs are deterministic). */
export function vaultRef(owner: PublicKey, mint: PublicKey): VaultRef {
  const address = findVaultPda(owner, mint);
  return { address, owner, mint, tokenAccount: findVaultTokensPda(address) };
}

export class VetoInstructions {
  constructor(private readonly program: VetoProgram) {}

  // ---------------- lifecycle ----------------

  /** Requires BOTH owner and guardian signatures. */
  createVault(p: CreateVaultParams): Promise<TransactionInstruction> {
    const v = vaultRef(p.owner, p.mint);
    const policy: Policy = {
      safeAddress: p.safeAddress,
      dailyLimit: p.dailyLimit,
      delaySeconds: p.delaySeconds,
      mode: p.mode,
    };
    return this.program.methods
      .createVault({ policy: encodePolicy(policy), trusted: p.trustedAddresses ?? [] })
      .accountsStrict({
        owner: p.owner,
        guardian: p.guardian,
        mint: p.mint,
        vault: v.address,
        vaultTokenAccount: v.tokenAccount,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .instruction();
  }

  deposit(v: VaultRef, depositor: PublicKey, source: PublicKey, amount: bigint) {
    return this.program.methods
      .deposit(toBN(amount))
      .accountsStrict({
        depositor,
        vault: v.address,
        vaultTokenAccount: v.tokenAccount,
        source,
        mint: v.mint,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .instruction();
  }

  // ---------------- withdrawal ----------------

  withdrawTrusted(v: VaultRef, destination: PublicKey, amount: bigint) {
    return this.program.methods
      .withdrawTrusted(toBN(amount))
      .accountsStrict({
        owner: v.owner,
        vault: v.address,
        vaultTokenAccount: v.tokenAccount,
        destination,
        mint: v.mint,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .instruction();
  }

  /**
   * `nonce` must be the vault's current `nextRequestNonce` (fetch the vault first).
   * Returns the request address alongside the instruction.
   */
  async requestWithdrawal(
    v: VaultRef,
    nonce: bigint,
    destination: PublicKey,
    amount: bigint,
  ): Promise<{ ix: TransactionInstruction; request: PublicKey }> {
    const request = findRequestPda(v.address, nonce);
    const ix = await this.program.methods
      .requestWithdrawal(toBN(amount))
      .accountsStrict({
        owner: v.owner,
        vault: v.address,
        vaultTokenAccount: v.tokenAccount,
        destination,
        request,
        systemProgram: SystemProgram.programId,
      })
      .instruction();
    return { ix, request };
  }

  approveWithdrawal(v: VaultRef, guardian: PublicKey, request: PublicKey) {
    return this.program.methods
      .approveWithdrawal()
      .accountsStrict({ guardian, vault: v.address, request })
      .instruction();
  }

  /** Permissionless: any fee payer may crank an executable request. */
  executeWithdrawal(v: VaultRef, req: Pick<WithdrawalRequest, "address" | "destination">) {
    return this.program.methods
      .executeWithdrawal()
      .accountsStrict({
        vault: v.address,
        vaultTokenAccount: v.tokenAccount,
        request: req.address,
        destination: req.destination,
        owner: v.owner,
        mint: v.mint,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .instruction();
  }

  /** `authority`: owner, guardian or watchtower (or anyone, for stale requests). */
  cancelWithdrawal(v: VaultRef, authority: PublicKey, request: PublicKey) {
    return this.program.methods
      .cancelWithdrawal()
      .accountsStrict({ authority, vault: v.address, request, owner: v.owner })
      .instruction();
  }

  // ---------------- admin ----------------

  addTrustedAddress(v: VaultRef, guardian: PublicKey, wallet: PublicKey) {
    return this.program.methods
      .addTrustedAddress(wallet)
      .accountsStrict({ owner: v.owner, guardian, vault: v.address })
      .instruction();
  }

  removeTrustedAddress(v: VaultRef, authority: PublicKey, wallet: PublicKey) {
    return this.program.methods
      .removeTrustedAddress(wallet)
      .accountsStrict({ authority, vault: v.address })
      .instruction();
  }

  updatePolicy(v: VaultRef, guardian: PublicKey, policy: Policy) {
    return this.program.methods
      .updatePolicy(encodePolicy(policy))
      .accountsStrict({ owner: v.owner, guardian, vault: v.address })
      .instruction();
  }

  tightenPolicy(v: VaultRef, authority: PublicKey, policy: Policy) {
    return this.program.methods
      .tightenPolicy(encodePolicy(policy))
      .accountsStrict({ authority, vault: v.address })
      .instruction();
  }

  rotateGuardian(v: VaultRef, guardian: PublicKey, newGuardian: PublicKey) {
    return this.program.methods
      .rotateGuardian()
      .accountsStrict({ owner: v.owner, guardian, newGuardian, vault: v.address })
      .instruction();
  }

  authorizeWatchtower(v: VaultRef, guardian: PublicKey, watchtower: PublicKey) {
    return this.program.methods
      .authorizeWatchtower(watchtower)
      .accountsStrict({ owner: v.owner, guardian, vault: v.address })
      .instruction();
  }

  /** Guardian only: a stolen owner key must not be able to switch off auto-freeze. */
  revokeWatchtower(v: VaultRef, guardian: PublicKey) {
    return this.program.methods
      .revokeWatchtower()
      .accountsStrict({ guardian, vault: v.address })
      .instruction();
  }

  // ---------------- emergency ----------------

  freeze(v: Pick<VaultRef, "address">, authority: PublicKey) {
    return this.program.methods
      .freeze()
      .accountsStrict({ authority, vault: v.address })
      .instruction();
  }

  /**
   * Atomic multi-vault freeze. Solana caps accounts per transaction, so split
   * large sets with `chunk()` and send one transaction per chunk.
   */
  freezeAll(authority: PublicKey, vaults: PublicKey[]) {
    return this.program.methods
      .freezeAll()
      .accountsStrict({ authority })
      .remainingAccounts(vaults.map((pubkey) => ({ pubkey, isSigner: false, isWritable: true })))
      .instruction();
  }

  unfreeze(v: VaultRef, guardian: PublicKey, revokeWatchtower = false) {
    return this.program.methods
      .unfreeze(revokeWatchtower)
      .accountsStrict({ guardian, vault: v.address })
      .instruction();
  }

  rescue(v: VaultRef, guardian: PublicKey, safeDestination: PublicKey) {
    return this.program.methods
      .rescue()
      .accountsStrict({
        guardian,
        vault: v.address,
        vaultTokenAccount: v.tokenAccount,
        safeDestination,
        mint: v.mint,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .instruction();
  }
}

/** Splits a list into batches (e.g. vaults for `freezeAll`). */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  if (size <= 0) throw new Error("chunk size must be positive");
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
