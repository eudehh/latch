import type { PublicKey } from "@solana/web3.js";

/**
 * Domain types exposed by the SDK. Amounts are `bigint` (never JS numbers:
 * u64 token amounts overflow 2^53). Enums are string unions, not Anchor's
 * `{ strict: {} }` objects. Conversion lives in `codec.ts`.
 */

export type SecurityMode = "standard" | "strict";
export type VaultStatus = "active" | "frozen";
export type RequestStatus = "pending" | "approved";

export interface Policy {
  /** Wallet whose token account receives rescued funds. */
  safeAddress: PublicKey;
  /** Max cumulative instant withdrawals per 24h window, in base units. */
  dailyLimit: bigint;
  delaySeconds: number;
  mode: SecurityMode;
}

export interface Vault {
  address: PublicKey;
  owner: PublicKey;
  guardian: PublicKey;
  watchtower: PublicKey | null;
  mint: PublicKey;
  tokenAccount: PublicKey;
  policy: Policy;
  trusted: PublicKey[];
  status: VaultStatus;
  policyVersion: bigint;
  window: { startedAt: number; spent: bigint };
  outstanding: bigint;
  nextRequestNonce: bigint;
}

export interface WithdrawalRequest {
  address: PublicKey;
  vault: PublicKey;
  nonce: bigint;
  mint: PublicKey;
  destination: PublicKey;
  amount: bigint;
  policyVersion: bigint;
  requestedAt: number;
  executableAt: number;
  status: RequestStatus;
}

export interface CreateVaultParams {
  owner: PublicKey;
  guardian: PublicKey;
  mint: PublicKey;
  safeAddress: PublicKey;
  dailyLimit: bigint;
  delaySeconds: number;
  mode: SecurityMode;
  trustedAddresses?: PublicKey[];
}
