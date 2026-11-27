//! Translation between Anchor's wire representation (BN, `{ variant: {} }`
//! enums, snake/camel quirks) and the SDK's domain types. The only file that
//! knows about both, so the rest of the SDK never touches BN.

import type { IdlTypes } from "@anchor-lang/core";
import type { PublicKey } from "@solana/web3.js";
import BN from "bn.js";

import type { Veto as VetoIdl } from "./idl/veto.js";
import type {
  Policy,
  RequestStatus,
  SecurityMode,
  Vault,
  VaultStatus,
  WithdrawalRequest,
} from "./types.js";

type T = IdlTypes<VetoIdl>;
export type RawPolicy = T["policy"];
export type RawVault = T["vault"];
export type RawRequest = T["withdrawalRequest"];

export const toBN = (v: bigint | number): BN => new BN(v.toString());
export const toBigInt = (v: BN): bigint => BigInt(v.toString());

/** `{ strict: {} }` -> "strict" */
function variant<V extends string>(e: object): V {
  const key = Object.keys(e)[0];
  if (!key) throw new Error("empty enum value");
  return key as V;
}

export function encodeMode(mode: SecurityMode): RawPolicy["mode"] {
  return (mode === "strict" ? { strict: {} } : { standard: {} }) as RawPolicy["mode"];
}

export function encodePolicy(p: Policy): RawPolicy {
  return {
    safeAddress: p.safeAddress,
    dailyLimit: toBN(p.dailyLimit),
    delaySeconds: toBN(p.delaySeconds),
    mode: encodeMode(p.mode),
  };
}

export function decodePolicy(raw: RawPolicy): Policy {
  return {
    safeAddress: raw.safeAddress,
    dailyLimit: toBigInt(raw.dailyLimit),
    delaySeconds: raw.delaySeconds.toNumber(),
    mode: variant<SecurityMode>(raw.mode),
  };
}

export function decodeVault(address: PublicKey, raw: RawVault): Vault {
  return {
    address,
    owner: raw.owner,
    guardian: raw.guardian,
    watchtower: raw.watchtower ?? null,
    mint: raw.mint,
    tokenAccount: raw.tokenAccount,
    policy: decodePolicy(raw.policy),
    trusted: raw.trusted,
    status: variant<VaultStatus>(raw.status),
    policyVersion: toBigInt(raw.policyVersion),
    window: { startedAt: raw.window.startedAt.toNumber(), spent: toBigInt(raw.window.spent) },
    outstanding: toBigInt(raw.outstanding),
    nextRequestNonce: toBigInt(raw.nextRequestNonce),
  };
}

export function decodeRequest(address: PublicKey, raw: RawRequest): WithdrawalRequest {
  return {
    address,
    vault: raw.vault,
    nonce: toBigInt(raw.nonce),
    mint: raw.mint,
    destination: raw.destination,
    amount: toBigInt(raw.amount),
    policyVersion: toBigInt(raw.policyVersion),
    requestedAt: raw.requestedAt.toNumber(),
    executableAt: raw.executableAt.toNumber(),
    status: variant<RequestStatus>(raw.status),
  };
}

/** A request is only executable if its version matches the vault's (see program docs). */
export function isRequestLive(req: WithdrawalRequest, vault: Vault): boolean {
  return req.policyVersion === vault.policyVersion && vault.status === "active";
}
