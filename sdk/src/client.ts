//! High-level facade: build -> sign (by every required signer) -> send -> confirm.
//! Thin on purpose: all logic is in the builders, codec and accounts layers.

import { Transaction, type Commitment, type Connection, type PublicKey, type TransactionInstruction } from "@solana/web3.js";

import { VetoAccounts } from "./accounts.js";
import { parseVetoError } from "./errors.js";
import { parseEvents, type VetoEvent } from "./events.js";
import { VetoInstructions, chunk, vaultRef, type VaultRef } from "./instructions.js";
import { createProgram } from "./program.js";
import type { TransactionSigner } from "./signer.js";
import type { CreateVaultParams, Vault } from "./types.js";

export interface VetoOptions {
  commitment?: Commitment;
}

export interface SendResult {
  signature: string;
}

/** Default `freezeAll` batch: comfortably under the per-transaction account limit. */
export const FREEZE_ALL_BATCH = 20;

export class Veto {
  readonly ix: VetoInstructions;
  readonly accounts: VetoAccounts;
  private readonly commitment: Commitment;

  constructor(
    readonly connection: Connection,
    opts: VetoOptions = {},
  ) {
    this.commitment = opts.commitment ?? "confirmed";
    const program = createProgram(connection);
    this.ix = new VetoInstructions(program);
    this.accounts = new VetoAccounts(program, this.commitment);
  }

  // ---------------- transport ----------------

  /**
   * Signs with every signer (first one pays fees) and confirms.
   * Program failures are thrown as typed `VetoError`s.
   */
  async send(ixs: TransactionInstruction[], signers: TransactionSigner[]): Promise<SendResult> {
    const [feePayer] = signers;
    if (!feePayer) throw new Error("at least one signer (the fee payer) is required");

    const { blockhash, lastValidBlockHeight } = await this.connection.getLatestBlockhash(this.commitment);
    let tx = new Transaction({ feePayer: feePayer.publicKey, blockhash, lastValidBlockHeight }).add(...ixs);
    for (const s of uniqueSigners(signers)) tx = await s.signTransaction(tx);

    try {
      const signature = await this.connection.sendRawTransaction(tx.serialize(), {
        preflightCommitment: this.commitment,
      });
      const { value } = await this.connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        this.commitment,
      );
      if (value.err) throw new Error(`transaction ${signature} failed: ${JSON.stringify(value.err)}`);
      return { signature };
    } catch (err) {
      throw parseVetoError(err) ?? err;
    }
  }

  /** Decoded Veto events emitted by a confirmed transaction. */
  async eventsOf(signature: string): Promise<VetoEvent[]> {
    const tx = await this.connection.getTransaction(signature, {
      commitment: this.commitment === "processed" ? "confirmed" : (this.commitment as "confirmed" | "finalized"),
      maxSupportedTransactionVersion: 0,
    });
    return parseEvents(tx?.meta?.logMessages ?? []);
  }

  // ---------------- lifecycle ----------------

  async createVault(
    params: Omit<CreateVaultParams, "owner" | "guardian">,
    owner: TransactionSigner,
    guardian: TransactionSigner,
  ): Promise<SendResult & { vault: VaultRef }> {
    const ix = await this.ix.createVault({ ...params, owner: owner.publicKey, guardian: guardian.publicKey });
    const res = await this.send([ix], [owner, guardian]);
    return { ...res, vault: vaultRef(owner.publicKey, params.mint) };
  }

  async deposit(v: VaultRef, depositor: TransactionSigner, source: PublicKey, amount: bigint) {
    return this.send([await this.ix.deposit(v, depositor.publicKey, source, amount)], [depositor]);
  }

  // ---------------- withdrawal ----------------

  async withdrawTrusted(v: VaultRef, owner: TransactionSigner, destination: PublicKey, amount: bigint) {
    return this.send([await this.ix.withdrawTrusted(v, destination, amount)], [owner]);
  }

  /**
   * Reads the vault's next nonce, then opens the request. Two concurrent calls
   * for the same vault race on the nonce; the loser fails cleanly and can retry.
   */
  async requestWithdrawal(
    vaultAddress: PublicKey,
    owner: TransactionSigner,
    destination: PublicKey,
    amount: bigint,
  ): Promise<SendResult & { request: PublicKey }> {
    const vault = await this.requireVault(vaultAddress);
    const { ix, request } = await this.ix.requestWithdrawal(vault, vault.nextRequestNonce, destination, amount);
    return { ...(await this.send([ix], [owner])), request };
  }

  async approveWithdrawal(v: VaultRef, guardian: TransactionSigner, request: PublicKey) {
    return this.send([await this.ix.approveWithdrawal(v, guardian.publicKey, request)], [guardian]);
  }

  /** Permissionless: `payer` can be anyone. */
  async executeWithdrawal(requestAddress: PublicKey, payer: TransactionSigner) {
    const req = await this.accounts.fetchRequest(requestAddress);
    if (!req) throw new Error(`request ${requestAddress.toBase58()} not found (already executed or canceled?)`);
    const vault = await this.requireVault(req.vault);
    return this.send([await this.ix.executeWithdrawal(vault, req)], [payer]);
  }

  async cancelWithdrawal(v: VaultRef, authority: TransactionSigner, request: PublicKey) {
    return this.send([await this.ix.cancelWithdrawal(v, authority.publicKey, request)], [authority]);
  }

  // ---------------- admin ----------------

  async addTrustedAddress(v: VaultRef, owner: TransactionSigner, guardian: TransactionSigner, wallet: PublicKey) {
    return this.send([await this.ix.addTrustedAddress(v, guardian.publicKey, wallet)], [owner, guardian]);
  }

  async authorizeWatchtower(v: VaultRef, owner: TransactionSigner, guardian: TransactionSigner, watchtower: PublicKey) {
    return this.send([await this.ix.authorizeWatchtower(v, guardian.publicKey, watchtower)], [owner, guardian]);
  }

  // ---------------- emergency ----------------

  async freeze(vault: PublicKey, authority: TransactionSigner) {
    return this.send([await this.ix.freeze({ address: vault }, authority.publicKey)], [authority]);
  }

  /**
   * Freezes many vaults: atomic within each batch, one transaction per batch.
   * Returns one result per batch so callers can retry only failed batches.
   */
  async freezeAll(
    authority: TransactionSigner,
    vaults: PublicKey[],
    batchSize = FREEZE_ALL_BATCH,
  ): Promise<PromiseSettledResult<SendResult>[]> {
    return Promise.allSettled(
      chunk(vaults, batchSize).map(async (batch) =>
        this.send([await this.ix.freezeAll(authority.publicKey, batch)], [authority]),
      ),
    );
  }

  async unfreeze(v: VaultRef, guardian: TransactionSigner, revokeWatchtower = false) {
    return this.send([await this.ix.unfreeze(v, guardian.publicKey, revokeWatchtower)], [guardian]);
  }

  async rescue(v: VaultRef, guardian: TransactionSigner, safeDestination: PublicKey) {
    return this.send([await this.ix.rescue(v, guardian.publicKey, safeDestination)], [guardian]);
  }

  // ---------------- helpers ----------------

  private async requireVault(address: PublicKey): Promise<Vault> {
    const vault = await this.accounts.fetchVault(address);
    if (!vault) throw new Error(`vault ${address.toBase58()} not found`);
    return vault;
  }
}

function uniqueSigners(signers: TransactionSigner[]): TransactionSigner[] {
  const seen = new Set<string>();
  return signers.filter((s) => {
    const k = s.publicKey.toBase58();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
