// Test doubles for the ports. Deterministic, no network.

import type { DomainEvent } from "../src/domain/events.js";
import type { VaultSnapshot } from "../src/domain/vault.js";
import type {
  Alert,
  CheckpointStore,
  Cursor,
  DefenseOutcome,
  Defender,
  EventSource,
  Notifier,
  ObservedTransaction,
  VaultDirectory,
} from "../src/ports/index.js";
import { CursorNotFoundError } from "../src/ports/index.js";

export const WATCHTOWER = "Watchtower1111111111111111111111111111111111";
export const T0 = 1_800_000_000_000; // ms

export function vault(overrides: Partial<VaultSnapshot> = {}): VaultSnapshot {
  return {
    address: "VaultA",
    owner: "OwnerA",
    guardian: "GuardianA",
    watchtower: WATCHTOWER,
    status: "active",
    balance: 1_000n,
    dailyLimit: 100n,
    mode: "standard",
    ...overrides,
  };
}

let sigCounter = 0;
export function requested(
  overrides: Partial<Extract<DomainEvent, { kind: "withdrawalRequested" }>> = {},
): Extract<DomainEvent, { kind: "withdrawalRequested" }> {
  sigCounter++;
  return {
    kind: "withdrawalRequested",
    signature: `sig${sigCounter}`,
    slot: sigCounter,
    index: 0,
    blockTime: T0 / 1000,
    observedAt: T0,
    vault: "VaultA",
    request: `Req${sigCounter}`,
    destination: "AttackerTokens",
    destinationOwner: "Attacker",
    destinationTrusted: false,
    amount: 1_000n,
    executableAt: T0 / 1000 + 3600,
    policyVersion: 0n,
    ...overrides,
  };
}

export const tx = (...events: DomainEvent[]): ObservedTransaction => ({
  signature: events[0]!.signature,
  slot: events[0]!.slot,
  events,
});

export class FakeSource implements EventSource {
  live: ((tx: ObservedTransaction) => void) | null = null;
  /** Full ordered history the backfill serves from. */
  history: ObservedTransaction[] = [];

  async subscribe(onTx: (tx: ObservedTransaction) => void) {
    this.live = onTx;
    return async () => {
      this.live = null;
    };
  }

  async backfill(since: Cursor | null, limit: number) {
    if (!since) return this.history.slice(0, limit);
    const at = this.history.findIndex((t) => t.signature === since.signature);
    if (at === -1) throw new CursorNotFoundError(since.signature);
    return this.history.slice(at + 1, at + 1 + limit);
  }
}

export class FakeDirectory implements VaultDirectory {
  vaults = new Map<string, VaultSnapshot>();
  closedRequests = new Set<string>();
  constructor(...vs: VaultSnapshot[]) {
    for (const v of vs) this.vaults.set(v.address, v);
  }
  async get(a: string) {
    return this.vaults.get(a) ?? null;
  }
  async listByGuardian(g: string) {
    return [...this.vaults.values()].filter((v) => v.guardian === g);
  }
  async isRequestOpen(r: string) {
    return !this.closedRequests.has(r);
  }
  invalidate() {}
}

export class FakeDefender implements Defender {
  readonly watchtower: string | null;
  freezes: string[][] = [];
  constructor(watchtower: string | null = WATCHTOWER, private readonly dir?: FakeDirectory) {
    this.watchtower = watchtower;
  }
  async freeze(v: string) {
    return this.freezeAll([v]);
  }
  async freezeAll(vs: string[]): Promise<DefenseOutcome> {
    this.freezes.push(vs);
    for (const v of vs) {
      const snap = this.dir?.vaults.get(v);
      if (snap) this.dir!.vaults.set(v, { ...snap, status: "frozen" });
    }
    return { ok: true, signature: `freeze${this.freezes.length}`, confirmedAt: T0 + 400 };
  }
}

export class RecordingNotifier implements Notifier {
  alerts: Alert[] = [];
  async notify(a: Alert) {
    this.alerts.push(a);
  }
}

export class MemoryCheckpoints implements CheckpointStore {
  saved: Cursor[] = [];
  constructor(private cursor: Cursor | null = null) {}
  async load() {
    return this.cursor;
  }
  async save(c: Cursor) {
    this.cursor = c;
    this.saved.push(c);
  }
}
