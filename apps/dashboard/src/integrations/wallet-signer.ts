//! Adapts the connected wallet (wallet-adapter) to the SDK's TransactionSigner.
//! The SDK only needs { publicKey, signTransaction }; no keys ever touch the app.

import type { PublicKey, Transaction } from "@solana/web3.js";
import type { TransactionSigner } from "@veto/sdk";

export interface SigningWallet {
  publicKey: PublicKey | null;
  signTransaction?: <T extends Transaction>(tx: T) => Promise<T>;
}

export function walletSigner(wallet: SigningWallet): TransactionSigner | null {
  const { publicKey, signTransaction } = wallet;
  if (!publicKey || !signTransaction) return null;
  return { publicKey, signTransaction: (tx) => signTransaction(tx) };
}
