//! Validates a trusted-destination candidate before asking two wallets to sign.
//! Mirrors the program (owner address rejected) and adds what the chain can't
//! check: a trusted wallet sharing the owner's seed phrase defeats the purpose.

import { PublicKey } from "@solana/web3.js";

import type { Address, VaultModel } from "@/contracts/models";

export type TrustedCheck =
  | { ok: false; error: string }
  | { ok: true; warning: string };

export const MAX_TRUSTED = 10;

export const SAME_SEED_WARNING =
  "Only trust wallets that don't share this vault's seed phrase. If the owner's seed is stolen, any wallet derived from it is stolen too, and up to the daily limit could move there instantly.";

export function checkTrustedCandidate(candidate: string, vault: Pick<VaultModel, "owner" | "guardian" | "trusted">): TrustedCheck {
  const address = normalize(candidate);
  if (!address) return { ok: false, error: "That isn't a valid Solana address." };
  if (address === vault.owner) {
    return { ok: false, error: "Your own wallet can't be a trusted destination: if it were stolen, the attacker could send funds to it instantly." };
  }
  if (vault.trusted.includes(address)) return { ok: false, error: "That address is already trusted." };
  if (vault.trusted.length >= MAX_TRUSTED) return { ok: false, error: `A vault can have at most ${MAX_TRUSTED} trusted addresses. Remove one first.` };
  return { ok: true, warning: SAME_SEED_WARNING };
}

function normalize(s: string): Address | null {
  try {
    return new PublicKey(s.trim()).toBase58();
  } catch {
    return null;
  }
}
