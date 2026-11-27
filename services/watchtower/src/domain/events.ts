//! Domain events: the Watchtower's own vocabulary, independent of Anchor/web3.
//! Keys are base58 strings and amounts are bigint, so events are serializable
//! and the domain has zero infrastructure imports.

export type Address = string;

/** Where and when an event was seen. */
export interface Observation {
  signature: string;
  slot: number;
  /** Position of the event inside its transaction (for dedupe). */
  index: number;
  /** Chain time (seconds), if the source knows it. */
  blockTime: number | null;
  /** Local wall clock (ms) when the Watchtower received it. */
  observedAt: number;
}

export type DomainEvent = Observation &
  (
    | {
        kind: "withdrawalRequested";
        vault: Address;
        request: Address;
        destination: Address;
        destinationOwner: Address;
        destinationTrusted: boolean;
        amount: bigint;
        executableAt: number;
        policyVersion: bigint;
      }
    | { kind: "withdrawalExecuted"; vault: Address; request: Address; amount: bigint }
    | { kind: "withdrawalCanceled"; vault: Address; request: Address }
    | { kind: "trustedWithdrawal"; vault: Address; destination: Address; amount: bigint; windowSpent: bigint }
    | { kind: "vaultFrozen"; vault: Address; frozenBy: Address }
    | { kind: "vaultUnfrozen"; vault: Address }
    | { kind: "watchtowerAuthorized"; vault: Address; watchtower: Address }
    | { kind: "watchtowerRevoked"; vault: Address; watchtower: Address; revokedBy: Address }
    | { kind: "policyChanged"; vault: Address }
    | { kind: "other"; vault: Address | null; name: string }
  );

export type EventKind = DomainEvent["kind"];

/** Stable identity of an event across live stream, backfill and retries. */
export function eventId(e: Pick<Observation, "signature" | "index">): string {
  return `${e.signature}:${e.index}`;
}

/** Events that change vault configuration, so cached snapshots must be refreshed. */
export function invalidatesSnapshot(e: DomainEvent): boolean {
  return (
    e.kind === "vaultFrozen" ||
    e.kind === "vaultUnfrozen" ||
    e.kind === "watchtowerAuthorized" ||
    e.kind === "watchtowerRevoked" ||
    e.kind === "policyChanged"
  );
}

export function vaultOf(e: DomainEvent): Address | null {
  return "vault" in e ? e.vault : null;
}
