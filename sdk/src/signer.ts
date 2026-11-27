import type { Keypair, PublicKey, Transaction } from "@solana/web3.js";

/**
 * The only thing the SDK needs from a wallet. Wallet-adapter / Wallet Standard
 * wallets (Phantom, Solflare, Backpack, Seed Vault) already satisfy this shape.
 * Several signers may partially sign the same transaction (owner + guardian).
 */
export interface TransactionSigner {
  publicKey: PublicKey;
  signTransaction<T extends Transaction>(tx: T): Promise<T>;
}

/**
 * Adapts an in-memory Keypair (tests, server-side services). The secret key
 * stays inside the closure; the SDK never serializes, logs or persists it.
 */
export function keypairSigner(keypair: Keypair): TransactionSigner {
  return {
    publicKey: keypair.publicKey,
    async signTransaction<T extends Transaction>(tx: T): Promise<T> {
      tx.partialSign(keypair);
      return tx;
    },
  };
}
