// Explicit import: browsers have no global Buffer (Node resolves this to its builtin).
import { Buffer } from "buffer";

import { PublicKey } from "@solana/web3.js";

import idl from "./idl/veto.json" with { type: "json" };

/** Program id comes from the IDL, so it always matches the build it was generated from. */
export const VETO_PROGRAM_ID = new PublicKey(idl.address);

export const SEEDS = {
  vault: Buffer.from("vault"),
  vaultTokens: Buffer.from("vault_tokens"),
  request: Buffer.from("request"),
} as const;

/** Mirrors `programs/veto/src/constants.rs`. */
export const LIMITS = {
  maxTrustedAddresses: 10,
  minDelaySeconds: 60 * 60,
  maxDelaySeconds: 30 * 24 * 60 * 60,
  spendingWindowSeconds: 24 * 60 * 60,
} as const;

/**
 * Byte offsets inside account data, used for server-side `memcmp` filters
 * (so listing scales with matches, not with every account of the program).
 * 8 = Anchor discriminator.
 */
export const OFFSETS = {
  vaultOwner: 8,
  vaultGuardian: 8 + 32,
  requestVault: 8,
} as const;
