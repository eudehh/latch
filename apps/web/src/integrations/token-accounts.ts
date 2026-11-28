import { PublicKey, SystemProgram, TransactionInstruction } from "@solana/web3.js";
import type { TransactionSigner, Veto, VaultRef } from "@veto/sdk";

import { destinationTokenAccount } from "@/domain/withdrawal";

const TOKEN_PROGRAM = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
const ASSOCIATED_TOKEN_PROGRAM = new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
const CREATE_IDEMPOTENT = 1;

/**
 * The program moves tokens into token accounts, not wallets. A destination that never held
 * this mint has no account yet, so every outflow creates it first; this is a no-op when it exists.
 */
export function ensureTokenAccount(payer: PublicKey, wallet: PublicKey, mint: PublicKey) {
  const account = new PublicKey(destinationTokenAccount(wallet.toBase58(), mint.toBase58()));
  const ix = new TransactionInstruction({
    programId: ASSOCIATED_TOKEN_PROGRAM,
    keys: [
      { pubkey: payer, isSigner: true, isWritable: true },
      { pubkey: account, isSigner: false, isWritable: true },
      { pubkey: wallet, isSigner: false, isWritable: false },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: TOKEN_PROGRAM, isSigner: false, isWritable: false },
    ],
    data: Buffer.from([CREATE_IDEMPOTENT]),
  });
  return { account, ix };
}

export async function withdrawTrustedTo(veto: Veto, vault: VaultRef, signer: TransactionSigner, wallet: PublicKey, amount: bigint) {
  const { account, ix } = ensureTokenAccount(signer.publicKey, wallet, vault.mint);
  return veto.send([ix, await veto.ix.withdrawTrusted(vault, account, amount)], [signer]);
}

export async function requestWithdrawalTo(veto: Veto, vaultAddress: PublicKey, signer: TransactionSigner, wallet: PublicKey, amount: bigint) {
  const vault = await veto.accounts.fetchVault(vaultAddress);
  if (!vault) throw new Error("The vault could not be read.");
  const { account, ix } = ensureTokenAccount(signer.publicKey, wallet, vault.mint);
  const request = await veto.ix.requestWithdrawal(vault, vault.nextRequestNonce, account, amount);
  return { ...(await veto.send([ix, request.ix], [signer])), request: request.request };
}

export async function rescueToSafeAddress(veto: Veto, vault: VaultRef, signer: TransactionSigner, safeWallet: PublicKey) {
  const { account, ix } = ensureTokenAccount(signer.publicKey, safeWallet, vault.mint);
  return veto.send([ix, await veto.ix.rescue(vault, signer.publicKey, account)], [signer]);
}
