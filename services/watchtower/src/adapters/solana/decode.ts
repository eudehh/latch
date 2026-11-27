//! Anti-corruption layer: SDK/Anchor events (BN, PublicKey) -> domain events
//! (bigint, base58). The only place where Anchor's shapes touch the Watchtower.

import { parseEvents, type VetoEvent } from "@veto/sdk";
import type { PublicKey } from "@solana/web3.js";

import type { DomainEvent, Observation } from "../../domain/events.js";

type Base = Omit<Observation, "index">;

const s = (k: PublicKey) => k.toBase58();
const big = (n: { toString(): string }) => BigInt(n.toString());

export function toDomainEvents(logs: readonly string[], base: Base, programId?: PublicKey): DomainEvent[] {
  return parseEvents(logs, programId).map((ev, index) => toDomain(ev, { ...base, index }));
}

export function toDomain(ev: VetoEvent, o: Observation): DomainEvent {
  switch (ev.name) {
    case "withdrawalRequested":
      return {
        ...o,
        kind: "withdrawalRequested",
        vault: s(ev.data.vault),
        request: s(ev.data.request),
        destination: s(ev.data.destination),
        destinationOwner: s(ev.data.destinationOwner),
        destinationTrusted: ev.data.destinationTrusted,
        amount: big(ev.data.amount),
        executableAt: Number(ev.data.executableAt.toString()),
        policyVersion: big(ev.data.policyVersion),
      };
    case "withdrawalExecuted":
      return { ...o, kind: "withdrawalExecuted", vault: s(ev.data.vault), request: s(ev.data.request), amount: big(ev.data.amount) };
    case "withdrawalCanceled":
      return { ...o, kind: "withdrawalCanceled", vault: s(ev.data.vault), request: s(ev.data.request) };
    case "trustedWithdrawal":
      return {
        ...o,
        kind: "trustedWithdrawal",
        vault: s(ev.data.vault),
        destination: s(ev.data.destination),
        amount: big(ev.data.amount),
        windowSpent: big(ev.data.windowSpent),
      };
    case "vaultFrozen":
      return { ...o, kind: "vaultFrozen", vault: s(ev.data.vault), frozenBy: s(ev.data.frozenBy) };
    case "vaultUnfrozen":
      return { ...o, kind: "vaultUnfrozen", vault: s(ev.data.vault) };
    case "watchtowerAuthorized":
      return { ...o, kind: "watchtowerAuthorized", vault: s(ev.data.vault), watchtower: s(ev.data.watchtower) };
    case "watchtowerRevoked":
      return {
        ...o,
        kind: "watchtowerRevoked",
        vault: s(ev.data.vault),
        watchtower: s(ev.data.watchtower),
        revokedBy: s(ev.data.revokedBy),
      };
    case "policyUpdated":
    case "trustedAddressAdded":
    case "trustedAddressRemoved":
    case "guardianRotated":
      return { ...o, kind: "policyChanged", vault: s(ev.data.vault) };
    default:
      return { ...o, kind: "other", vault: "vault" in ev.data ? s(ev.data.vault) : null, name: ev.name };
  }
}
