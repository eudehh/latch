//! The Watchtower use case:
//!   source -> dedupe -> per-vault serial queue -> snapshot -> rules -> act -> notify
//!
//! Correctness rules:
//! - The checkpoint only advances through ordered backfill (`reconcile`), so
//!   everything at or before the cursor is guaranteed processed, even if the
//!   live stream dropped messages or the process crashed. Live events are a
//!   fast path; dedupe makes the overlap harmless.
//! - Rules see CHAIN time, so replays reach the same decisions as live runs.
//! - Before freezing over a request, we check it is still open, so an old,
//!   already-executed request can never trigger a wrongful freeze (DoS).

import { RiskEngine, type Assessment } from "../domain/engine.js";
import { eventId, invalidatesSnapshot, vaultOf, type DomainEvent } from "../domain/events.js";
import type { VaultSnapshot } from "../domain/vault.js";
import type {
  ActivityStore,
  Alert,
  CheckpointStore,
  Clock,
  Cursor,
  DefenseOutcome,
  Defender,
  EventSource,
  Logger,
  Notifier,
  ObservedTransaction,
  VaultDirectory,
} from "../ports/index.js";
import { CursorNotFoundError } from "../ports/index.js";
import { Deduper } from "./dedupe.js";
import { KeyedExecutor } from "./keyed-executor.js";
import { Metrics } from "./metrics.js";
import { ownsKey, SINGLE_SHARD, type Shard } from "./sharding.js";

export interface WatchtowerDeps {
  source: EventSource;
  directory: VaultDirectory;
  activity: ActivityStore;
  engine: RiskEngine;
  defender: Defender;
  notifier: Notifier;
  checkpoints: CheckpointStore;
  logger: Logger;
  clock: Clock;
}

export interface WatchtowerOptions {
  shard?: Shard;
  concurrency?: number;
  reconcileIntervalMs?: number;
  backfillLimit?: number;
  /** How long request activity is kept for burst / cross-vault rules. */
  activityRetentionMs?: number;
}

export class Watchtower {
  readonly metrics = new Metrics();
  private readonly executor: KeyedExecutor;
  private readonly deduper = new Deduper();
  private readonly shard: Shard;
  private cursor: Cursor | null = null;
  private unsubscribe: (() => Promise<void>) | null = null;
  private timer: NodeJS.Timeout | null = null;
  private reconciling: Promise<void> | null = null;

  constructor(
    private readonly deps: WatchtowerDeps,
    private readonly opts: WatchtowerOptions = {},
  ) {
    this.shard = opts.shard ?? SINGLE_SHARD;
    this.executor = new KeyedExecutor(opts.concurrency ?? 16);
  }

  get checkpoint(): Cursor | null {
    return this.cursor;
  }

  async start(): Promise<void> {
    const { logger, checkpoints, source, defender } = this.deps;
    this.cursor = await checkpoints.load();
    logger.info("watchtower starting", {
      shard: `${this.shard.index}/${this.shard.count}`,
      mode: defender.watchtower ? "auto-freeze" : "alert-only",
      watchtower: defender.watchtower,
      resumeFrom: this.cursor?.signature ?? null,
    });

    // Subscribe first, then backfill: anything landing in between arrives via
    // both paths and is deduped, instead of falling through the gap.
    this.unsubscribe = await source.subscribe((tx) => {
      this.metrics.inc("tx_live");
      void this.ingest(tx).catch((err) => logger.error("live ingest failed", { err: String(err) }));
    });
    await this.reconcile();

    const every = this.opts.reconcileIntervalMs ?? 30_000;
    this.timer = setInterval(() => {
      void this.reconcile().catch((err) => logger.error("reconcile failed", { err: String(err) }));
    }, every);
    this.timer.unref();
  }

  async stop(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    await this.unsubscribe?.();
    await this.reconciling;
    await this.executor.drain();
    this.deps.logger.info("watchtower stopped", this.metrics.snapshot());
  }

  /** Ordered catch-up from the checkpoint. Heals live-stream gaps; advances the checkpoint. */
  reconcile(): Promise<void> {
    // Never run two reconciliations at once.
    this.reconciling ??= this.doReconcile().finally(() => {
      this.reconciling = null;
    });
    return this.reconciling;
  }

  private async doReconcile(): Promise<void> {
    const { source, checkpoints, activity, clock, logger } = this.deps;
    const limit = this.opts.backfillLimit ?? 500;
    for (;;) {
      let txs: ObservedTransaction[];
      try {
        txs = await source.backfill(this.cursor, limit);
      } catch (err) {
        if (!(err instanceof CursorNotFoundError)) throw err;
        // Without this the watchtower would retry the same unknown cursor forever.
        logger.warn("checkpoint not found on the node; resuming from recent history", { checkpoint: err.signature });
        this.cursor = null;
        continue;
      }
      for (const tx of txs) {
        await this.ingest(tx);
        this.cursor = { signature: tx.signature, slot: tx.slot };
      }
      if (this.cursor) await checkpoints.save(this.cursor);
      if (txs.length < limit) break;
    }
    activity.prune(clock.now() - (this.opts.activityRetentionMs ?? 60 * 60_000));
  }

  /** Queues each new event on its vault's serial lane; resolves when all are handled. */
  async ingest(tx: ObservedTransaction): Promise<void> {
    const jobs: Promise<void>[] = [];
    for (const e of tx.events) {
      if (!this.deduper.firstSeen(eventId(e))) {
        this.metrics.inc("events_deduped");
        continue;
      }
      const lane = vaultOf(e) ?? "_global";
      jobs.push(
        this.executor.run(lane, () => this.handle(e)).catch((err) => {
          this.metrics.inc("events_failed");
          this.deps.logger.error("event handling failed", { event: eventId(e), err: String(err) });
        }),
      );
    }
    await Promise.all(jobs);
  }

  private async handle(e: DomainEvent): Promise<void> {
    const { directory, activity, engine, defender, logger } = this.deps;
    this.metrics.inc(`events_${e.kind}`);
    const vaultAddr = vaultOf(e);
    if (!vaultAddr) return;

    if (invalidatesSnapshot(e)) directory.invalidate(vaultAddr);
    const vault = await directory.get(vaultAddr);
    if (!vault) {
      logger.warn("event for unknown vault", { vault: vaultAddr, kind: e.kind });
      return;
    }
    if (!ownsKey(this.shard, vault.guardian)) {
      this.metrics.inc("events_other_shard");
      return;
    }

    const at = eventTimeMs(e);
    if (e.kind === "withdrawalRequested") activity.recordRequest(vault.address, vault.guardian, at);

    const autoFreeze = defender.watchtower !== null && vault.watchtower === defender.watchtower;
    const assessment = engine.assess(e, { vault, activity, now: at }, autoFreeze);
    if (assessment.action === "none") return;

    if (assessment.action === "freeze" && e.kind === "withdrawalRequested" && !(await directory.isRequestOpen(e.request))) {
      // Historical event: the request is already gone. Freezing now would only be a DoS.
      assessment.action = "alert";
      this.metrics.inc("freeze_skipped_stale");
    }

    const alert: Alert = {
      vault: vault.address,
      guardian: vault.guardian,
      owner: vault.owner,
      trigger: { kind: e.kind, signature: e.signature, slot: e.slot },
      assessment,
    };
    if (assessment.action === "freeze") alert.defense = await this.defend(e, vault, assessment);

    this.metrics.inc(`alerts_${assessment.action}`);
    await this.deps.notifier.notify(alert).catch((err) => logger.error("notify failed", { err: String(err) }));
  }

  /** Freezes the vault, or every opted-in vault of the guardian on a cross-vault attack. */
  private async defend(
    e: DomainEvent,
    vault: VaultSnapshot,
    assessment: Assessment,
  ): Promise<DefenseOutcome & { latencyMs?: number }> {
    const { defender, directory, logger } = this.deps;
    let targets = [vault.address];
    if (assessment.findings.some((f) => f.ruleId === "cross-vault")) {
      const siblings = await directory.listByGuardian(vault.guardian);
      targets = siblings
        .filter((v) => v.status === "active" && v.watchtower === defender.watchtower)
        .map((v) => v.address);
      if (!targets.includes(vault.address)) targets.push(vault.address);
    }

    const outcome = targets.length > 1 ? await defender.freezeAll(targets) : await defender.freeze(vault.address);
    for (const t of targets) directory.invalidate(t);

    if (!outcome.ok) {
      this.metrics.inc("freeze_failed");
      logger.error("freeze failed", { vaults: targets, reason: outcome.reason });
      return outcome;
    }
    const latencyMs = outcome.confirmedAt - e.observedAt;
    this.metrics.inc("freezes", targets.length);
    this.metrics.observe("detection_to_freeze", latencyMs);
    logger.info("vault frozen", { vaults: targets, signature: outcome.signature, latencyMs });
    return { ...outcome, latencyMs };
  }
}

function eventTimeMs(e: DomainEvent): number {
  return e.blockTime !== null ? e.blockTime * 1000 : e.observedAt;
}
