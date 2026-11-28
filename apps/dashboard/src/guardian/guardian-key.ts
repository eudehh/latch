//! The guardian's "second device" key. A burner keypair kept in localStorage:
//! acceptable for a devnet demo only, and the UI says so wherever it appears.

import { Keypair } from "@solana/web3.js";

export const GUARDIAN_KEY_STORAGE = "veto.guardian.key.v1";

export interface GuardianKey {
  keypair: Keypair;
  /** False when storage is blocked: the key lives only until this tab closes. */
  persisted: boolean;
}

type KeyStorage = Pick<Storage, "getItem" | "setItem">;

export function loadOrCreateGuardianKey(storage: KeyStorage | null): GuardianKey {
  try {
    const raw = storage?.getItem(GUARDIAN_KEY_STORAGE);
    if (raw) {
      const bytes = JSON.parse(raw) as number[];
      return { keypair: Keypair.fromSecretKey(Uint8Array.from(bytes)), persisted: true };
    }
  } catch {
    /* corrupt entry: fall through and mint a fresh key */
  }
  const keypair = Keypair.generate();
  try {
    storage?.setItem(GUARDIAN_KEY_STORAGE, JSON.stringify(Array.from(keypair.secretKey)));
    return { keypair, persisted: storage !== null };
  } catch {
    return { keypair, persisted: false };
  }
}

let cached: GuardianKey | null = null;

/** One key per page load, shared by every component. */
export function getGuardianKey(): GuardianKey {
  cached ??= loadOrCreateGuardianKey(typeof localStorage === "undefined" ? null : localStorage);
  return cached;
}
