//! Who is looking at a vault, and whether they can act on it. Watch mode loads
//! any vault by address with no wallet: on-chain data is public, actions are not.

import { PublicKey } from "@solana/web3.js";

import type { Address, VaultModel } from "@/contracts/models";
import { rolesOf } from "./capabilities";

export type WatchKind = "vault" | "owner";

export interface WatchTarget {
  kind: WatchKind;
  address: Address;
}

interface ParamReader {
  get(name: string): string | null;
}

export function parseAddress(input: string | null | undefined): Address | null {
  const value = input?.trim();
  if (!value) return null;
  try {
    return new PublicKey(value).toBase58();
  } catch {
    return null;
  }
}

/** `?vault=` wins over `?owner=`; anything that is not a valid public key is ignored. */
export function parseWatchTarget(params: ParamReader): WatchTarget | null {
  const vault = parseAddress(params.get("vault"));
  if (vault) return { kind: "vault", address: vault };
  const owner = parseAddress(params.get("owner"));
  return owner ? { kind: "owner", address: owner } : null;
}

export function watchQuery(target: WatchTarget | null): string {
  return target ? `?${target.kind}=${target.address}` : "";
}

export const READ_ONLY_REASON = "Viewing read-only. Connect the owner wallet.";

/** In watch mode, a wallet with no role on the vault cannot act, whatever it is. */
export function readOnlyReason(watching: boolean, wallet: Address | null, vault: VaultModel): string | undefined {
  if (!watching) return undefined;
  return rolesOf(wallet, vault).length > 0 ? undefined : READ_ONLY_REASON;
}
