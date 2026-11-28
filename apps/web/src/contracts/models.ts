/**
 * Typed data models the UI consumes. Components never see PublicKey, BN or
 * Anchor shapes: integrations translate into these, so the UI is testable with
 * plain objects and stays decoupled from web3 library churn.
 */

export type Address = string;
export type Cluster = "localnet" | "devnet";

/** An exact on-chain amount. Never a float, never a fiat value. */
export interface TokenAmount {
  raw: bigint;
  decimals: number;
  symbol: string;
}

export type SecurityMode = "standard" | "strict";
export type VaultStatus = "active" | "frozen";

export interface PolicyModel {
  safeAddress: Address;
  dailyLimit: TokenAmount;
  delaySeconds: number;
  mode: SecurityMode;
}

export interface VaultModel {
  address: Address;
  owner: Address;
  guardian: Address;
  /** Restricted key allowed to freeze/cancel, if the vault opted in. */
  watchtower: Address | null;
  mint: Address;
  tokenAccount: Address;
  status: VaultStatus;
  policy: PolicyModel;
  trusted: Address[];
  /** Assets actually deposited in the vault. `null` = balance could not be read. */
  balance: TokenAmount | null;
  /** Reserved by live pending requests. */
  outstanding: TokenAmount;
  windowSpent: TokenAmount;
  /** Unix seconds when the current 24h spending window opened. */
  windowStartedAt?: number;
  policyVersion: bigint;
}

export type RequestStatus = "pending" | "approved";

export interface RequestModel {
  address: Address;
  vault: Address;
  nonce: bigint;
  destination: Address;
  amount: TokenAmount;
  requestedAt: number; // unix seconds
  executableAt: number; // unix seconds
  status: RequestStatus;
  /** False once a freeze or policy change invalidated it (awaiting cleanup). */
  live: boolean;
}

export type ActivityKind =
  | "vaultCreated"
  | "deposited"
  | "trustedWithdrawal"
  | "withdrawalRequested"
  | "withdrawalApproved"
  | "withdrawalExecuted"
  | "withdrawalCanceled"
  | "vaultFrozen"
  | "vaultUnfrozen"
  | "rescued"
  | "policyChanged"
  | "watchtowerChanged";

export interface ActivityItem {
  id: string; // signature:index
  signature: string;
  slot: number;
  blockTime: number | null;
  vault: Address;
  kind: ActivityKind;
  amount?: TokenAmount;
  actor?: Address;
  counterparty?: Address;
}

/** Whether a dependency is reachable, observed rather than assumed. */
export type Reachability = "checking" | "reachable" | "unreachable";

export type WatchtowerService =
  | { state: "unconfigured" }
  | { state: "checking" }
  | { state: "offline" }
  | { state: "online"; checkpointSlot: number | null };

/** Watchtower alerts. No API exists yet: every record is sample data. */
export interface AlertRecord {
  id: string;
  vault: Address;
  at: number; // unix seconds
  action: "alert" | "alert-freeze-recommended" | "freeze";
  severity: "low" | "medium" | "high" | "critical";
  reasons: string[];
  source: "sample";
}
