//! Defender: submits freeze transactions with the restricted watchtower key.
//! The program guarantees this key can only freeze and cancel, so even a
//! compromised Watchtower can't move funds (worst case: DoS, which the guardian
//! undoes with `unfreeze(revoke_watchtower = true)`).

import { PublicKey } from "@solana/web3.js";
import { chunk, FREEZE_ALL_BATCH, VetoError, type TransactionSigner, type Veto } from "@veto/sdk";

import type { Address } from "../../domain/events.js";
import type { DefenseOutcome, Defender } from "../../ports/index.js";

export interface RetryPolicy {
  attempts: number;
  baseDelayMs: number;
}

/** Program errors where retrying can't help (we lost authority, input is wrong). */
const PERMANENT = new Set(["Unauthorized", "NoPolicyChange"]);

export class SolanaDefender implements Defender {
  readonly watchtower: Address;

  constructor(
    private readonly veto: Veto,
    private readonly signer: TransactionSigner,
    private readonly retry: RetryPolicy = { attempts: 4, baseDelayMs: 250 },
    private readonly now: () => number = Date.now,
  ) {
    this.watchtower = signer.publicKey.toBase58();
  }

  freeze(vault: Address): Promise<DefenseOutcome> {
    return this.withRetry(async () => {
      const ix = await this.veto.ix.freeze({ address: new PublicKey(vault) }, this.signer.publicKey);
      return this.veto.send([ix], [this.signer]);
    });
  }

  async freezeAll(vaults: Address[]): Promise<DefenseOutcome> {
    // Each batch is atomic on-chain; batches are independent so one bad batch
    // doesn't block the others.
    const results = await Promise.all(
      chunk(vaults, FREEZE_ALL_BATCH).map((batch) =>
        this.withRetry(async () => {
          const ix = await this.veto.ix.freezeAll(
            this.signer.publicKey,
            batch.map((v) => new PublicKey(v)),
          );
          return this.veto.send([ix], [this.signer]);
        }),
      ),
    );
    const failed = results.find((r): r is Extract<DefenseOutcome, { ok: false }> => !r.ok);
    return failed ?? results[results.length - 1]!;
  }

  /** Freeze is idempotent on-chain, so retrying after an ambiguous failure is always safe. */
  private async withRetry(send: () => Promise<{ signature: string }>): Promise<DefenseOutcome> {
    let last = "unknown error";
    for (let attempt = 1; attempt <= this.retry.attempts; attempt++) {
      try {
        const { signature } = await send();
        return { ok: true, signature, confirmedAt: this.now() };
      } catch (err) {
        if (err instanceof VetoError && PERMANENT.has(err.errorName)) {
          return { ok: false, reason: err.message, retryable: false };
        }
        last = err instanceof Error ? err.message : String(err);
        if (attempt < this.retry.attempts) {
          await new Promise((r) => setTimeout(r, this.retry.baseDelayMs * 2 ** (attempt - 1)));
        }
      }
    }
    return { ok: false, reason: last, retryable: true };
  }
}

/** Alert-only mode: no key configured, never acts. */
export class NoopDefender implements Defender {
  readonly watchtower = null;
  async freeze(): Promise<DefenseOutcome> {
    return { ok: false, reason: "alert-only mode: no watchtower key configured", retryable: false };
  }
  async freezeAll(): Promise<DefenseOutcome> {
    return this.freeze();
  }
}
