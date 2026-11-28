import { PublicKey } from "@solana/web3.js";
import { Buffer } from "buffer";

import { SEEDS, VETO_PROGRAM_ID } from "./constants.js";

export function findVaultPda(
  owner: PublicKey,
  mint: PublicKey,
  programId = VETO_PROGRAM_ID,
): PublicKey {
  return PublicKey.findProgramAddressSync([SEEDS.vault, owner.toBuffer(), mint.toBuffer()], programId)[0];
}

export function findVaultTokensPda(vault: PublicKey, programId = VETO_PROGRAM_ID): PublicKey {
  return PublicKey.findProgramAddressSync([SEEDS.vaultTokens, vault.toBuffer()], programId)[0];
}

export function findRequestPda(
  vault: PublicKey,
  nonce: bigint,
  programId = VETO_PROGRAM_ID,
): PublicKey {
  const le = Buffer.alloc(8);
  le.writeBigUInt64LE(nonce);
  return PublicKey.findProgramAddressSync([SEEDS.request, vault.toBuffer(), le], programId)[0];
}
