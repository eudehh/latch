// The full application pipeline against fake ports: no chain, fully deterministic.

import { describe, expect, it } from "vitest";

import { InMemoryActivityStore } from "../src/adapters/memory/activity-store.js";
import { silentLogger } from "../src/adapters/logger.js";
import { Watchtower } from "../src/application/watchtower.js";
import { RiskEngine } from "../src/domain/engine.js";
import { defaultRules } from "../src/domain/rules/index.js";
import {
  FakeDefender,
  FakeDirectory,
  FakeSource,
  MemoryCheckpoints,
  RecordingNotifier,
  T0,
  requested,
  tx,
  vault,
} from "./fakes.js";

function build(opts: { vaults?: ReturnType<typeof vault>[]; defender?: "auto" | "alert-only"; shard?: { index: number; count: number } } = {}) {
  const source = new FakeSource();
  const directory = new FakeDirectory(...(opts.vaults ?? [vault()]));
  const defender = opts.defender === "alert-only" ? new FakeDefender(null) : new FakeDefender(undefined, directory);
  const notifier = new RecordingNotifier();
  const checkpoints = new MemoryCheckpoints();
  const wt = new Watchtower(
    {
      source,
      directory,
      activity: new InMemoryActivityStore(),
      engine: new RiskEngine(defaultRules()),
      defender,
      notifier,
      checkpoints,
      logger: silentLogger,
      clock: { now: () => T0 },
    },
    { reconcileIntervalMs: 3_600_000, shard: opts.shard },
  );
  return { wt, source, directory, defender, notifier, checkpoints };
}

describe("Watchtower pipeline", () => {
  it("auto-freezes a drain attempt and reports detection-to-freeze latency", async () => {
    const { wt, defender, notifier } = build();
    await wt.ingest(tx(requested({ amount: 1_000n })));

    expect(defender.freezes).toEqual([["VaultA"]]);
    expect(notifier.alerts).toHaveLength(1);
    const alert = notifier.alerts[0]!;
    expect(alert.assessment.action).toBe("freeze");
    expect(alert.defense).toMatchObject({ ok: true, latencyMs: 400 });
    expect(wt.metrics.snapshot().latencyMs.detection_to_freeze?.count).toBe(1);
  });

  it("acts once when the same event arrives live and via backfill", async () => {
    const { wt, source, defender } = build();
    const t = tx(requested({ amount: 1_000n }));
    source.history.push(t);
    await wt.start();
    source.live!(t);
    await wt.ingest(t);
    await wt.stop();
    expect(defender.freezes).toHaveLength(1);
    expect(wt.metrics.counters.events_deduped).toBeGreaterThanOrEqual(1);
  });

  it("does not freeze over a request that is already closed (historical replay)", async () => {
    const { wt, directory, defender, notifier } = build();
    const e = requested({ amount: 1_000n });
    directory.closedRequests.add(e.request);
    await wt.ingest(tx(e));
    expect(defender.freezes).toHaveLength(0);
    expect(notifier.alerts[0]!.assessment.action).toBe("alert");
  });

  it("alert-only mode never freezes but tells the guardian a freeze is recommended", async () => {
    const { wt, defender, notifier } = build({ defender: "alert-only" });
    await wt.ingest(tx(requested({ amount: 1_000n })));
    expect(defender.freezes).toHaveLength(0);
    expect(notifier.alerts[0]!.assessment.action).toBe("alert-freeze-recommended");
  });

  it("a second request on a now-frozen vault alerts instead of freezing again", async () => {
    const { wt, defender, notifier } = build();
    await wt.ingest(tx(requested({ amount: 1_000n })));
    await wt.ingest(tx(requested({ amount: 1_000n })));
    expect(defender.freezes).toHaveLength(1);
    expect(notifier.alerts.map((a) => a.assessment.action)).toEqual(["freeze", "alert"]);
  });

  it("cross-vault attack freezes every opted-in vault of the guardian at once", async () => {
    const vaults = [
      vault({ address: "VaultA" }),
      vault({ address: "VaultB" }),
      vault({ address: "VaultC", watchtower: null }), // not opted in: left alone
      vault({ address: "VaultX", guardian: "SomeoneElse" }),
    ];
    const { wt, defender } = build({ vaults });
    // Small trusted requests: individually harmless.
    await wt.ingest(tx(requested({ vault: "VaultA", amount: 1n, destinationTrusted: true })));
    await wt.ingest(tx(requested({ vault: "VaultB", amount: 1n, destinationTrusted: true })));

    expect(defender.freezes).toHaveLength(1);
    expect(defender.freezes[0]!.sort()).toEqual(["VaultA", "VaultB"]);
  });

  it("processes only vaults whose guardian belongs to this shard", async () => {
    // Find which of two shards owns GuardianA, then run as the OTHER shard.
    const { fnv1a } = await import("../src/application/sharding.js");
    const other = { index: (fnv1a("GuardianA") + 1) % 2, count: 2 };
    const { wt, defender, notifier } = build({ shard: other });
    await wt.ingest(tx(requested({ amount: 1_000n })));
    expect(defender.freezes).toHaveLength(0);
    expect(notifier.alerts).toHaveLength(0);
    expect(wt.metrics.counters.events_other_shard).toBe(1);
  });

  it("advances the checkpoint through ordered backfill and resumes after it", async () => {
    const { wt, source, checkpoints } = build();
    const a = tx(requested({ amount: 1n, destinationTrusted: true }));
    const b = tx(requested({ amount: 1n, destinationTrusted: true }));
    source.history.push(a, b);
    await wt.reconcile();
    expect(wt.checkpoint?.signature).toBe(b.signature);
    expect(checkpoints.saved.at(-1)?.signature).toBe(b.signature);

    // A gap: an event the live stream never delivered gets picked up next reconcile.
    const missed = tx(requested({ amount: 1_000n }));
    source.history.push(missed);
    await wt.reconcile();
    expect(wt.checkpoint?.signature).toBe(missed.signature);
  });

  it("resumes from recent history when its checkpoint was pruned from the node", async () => {
    const { wt, source, checkpoints, defender } = build();
    await checkpoints.save({ signature: "pruned", slot: 1 });
    const attack = tx(requested({ amount: 1_000n }));
    source.history.push(attack);
    await wt.start();
    await wt.stop();
    expect(wt.checkpoint?.signature).toBe(attack.signature);
    expect(defender.freezes).toEqual([["VaultA"]]);
  });
});
