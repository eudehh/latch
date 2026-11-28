//! Ports: what the application needs from the outside world. Adapters implement
//! these (Solana RPC, in-memory, webhook...). Swapping RPC websockets for a
//! Yellowstone gRPC stream, or memory for Redis, touches only adapters.

import type { Address, DomainEvent } from "../domain/events.js";
import type { Assessment } from "../domain/engine.js";
import type { ActivityView, VaultSnapshot } from "../domain/vault.js";

/** A confirmed, successful program transaction, already decoded into domain events. */
export interface ObservedTransaction {
  signature: string;
  slot: number;
  events: DomainEvent[];
}

export interface Cursor {
  signature: string;
  slot: number;
}

export interface EventSource {
  /** Live stream. Returns an unsubscribe function. */
  subscribe(onTx: (tx: ObservedTransaction) => void): Promise<() => Promise<void>>;
  /**
   * Everything after `since` (exclusive), oldest first. Used at startup and to heal stream gaps.
   * Throws `CursorNotFoundError` when the node no longer knows `since`.
   */
  backfill(since: Cursor | null, limit: number): Promise<ObservedTransaction[]>;
}

/** The checkpoint's transaction is gone from the node's history (pruned ledger, reset localnet). */
export class CursorNotFoundError extends Error {
  constructor(readonly signature: string) {
    super(`checkpoint transaction ${signature} is not in the node's history`);
    this.name = "CursorNotFoundError";
  }
}

export interface VaultDirectory {
  get(vault: Address): Promise<VaultSnapshot | null>;
  /** Every vault protected by a guardian (for multi-vault freezes). */
  listByGuardian(guardian: Address): Promise<VaultSnapshot[]>;
  /** False once a request was executed or canceled (its account is closed). */
  isRequestOpen(request: Address): Promise<boolean>;
  invalidate(vault: Address): void;
}

export interface ActivityStore extends ActivityView {
  recordRequest(vault: Address, guardian: Address, atMs: number): void;
  /** Drops entries older than `beforeMs` (bounded memory). */
  prune(beforeMs: number): void;
}

export interface CheckpointStore {
  load(): Promise<Cursor | null>;
  save(cursor: Cursor): Promise<void>;
}

export type DefenseOutcome =
  | { ok: true; signature: string; confirmedAt: number }
  | { ok: false; reason: string; retryable: boolean };

/** Executes defensive actions with the restricted watchtower key. Never moves funds. */
export interface Defender {
  /** Our watchtower public key, or null in alert-only mode (no key configured). */
  readonly watchtower: Address | null;
  freeze(vault: Address): Promise<DefenseOutcome>;
  /** Atomic multi-vault freeze (batched by the adapter if needed). */
  freezeAll(vaults: Address[]): Promise<DefenseOutcome>;
}

export interface Alert {
  vault: Address;
  guardian: Address;
  owner: Address;
  trigger: { kind: DomainEvent["kind"]; signature: string; slot: number };
  assessment: Assessment;
  defense?: DefenseOutcome & { latencyMs?: number };
}

export interface Notifier {
  notify(alert: Alert): Promise<void>;
}

export interface Logger {
  info(msg: string, fields?: Record<string, unknown>): void;
  warn(msg: string, fields?: Record<string, unknown>): void;
  error(msg: string, fields?: Record<string, unknown>): void;
}

export interface Clock {
  now(): number;
}
