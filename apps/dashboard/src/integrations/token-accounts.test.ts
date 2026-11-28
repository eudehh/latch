import { PublicKey } from "@solana/web3.js";
import { describe, expect, it, vi } from "vitest";

import { destinationTokenAccount } from "@/domain/withdrawal";

import { ensureTokenAccount } from "./token-accounts";

// Noble's byte checks require the same Uint8Array realm as Node's Buffer.
vi.stubGlobal("Uint8Array", Object.getPrototypeOf(Buffer.prototype).constructor);

const key = (n: number) => new PublicKey(new Uint8Array(32).fill(n));

describe("ensureTokenAccount", () => {
  it("targets the wallet's associated token account with an idempotent create", () => {
    const [payer, wallet, mint] = [key(1), key(2), key(3)];
    const { account, ix } = ensureTokenAccount(payer, wallet, mint);
    expect(account.toBase58()).toBe(destinationTokenAccount(wallet.toBase58(), mint.toBase58()));
    expect([...ix.data]).toEqual([1]);
    expect(ix.keys.map((k) => k.pubkey.toBase58()).slice(0, 4)).toEqual([payer, account, wallet, mint].map((k) => k.toBase58()));
    expect(ix.keys[0]).toMatchObject({ isSigner: true, isWritable: true });
  });
});
