// End-to-end: real validator, real program, real RPC websocket + backfill,
// real freeze transactions signed by an in-memory watchtower key.

import { Keypair } from "@solana/web3.js";
import { keypairSigner, VETO_PROGRAM_ID } from "@veto/sdk";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { ONE, vaultFixture, world, type VaultFixture, type World } from "../../../sdk/test/helpers.js";
import { InMemoryActivityStore } from "../src/adapters/memory/activity-store.js";
import { InMemoryCheckpointStore } from "../src/adapters/memory/checkpoint-store.js";
import { silentLogger } from "../src/adapters/logger.js";
import { SolanaDefender } from "../src/adapters/solana/defender.js";
import { RpcEventSource } from "../src/adapters/solana/rpc-event-source.js";
import { RpcVaultDirectory } from "../src/adapters/solana/vault-directory.js";
import { Watchtower } from "../src/application/watchtower.js";
import { RiskEngine } from "../src/domain/engine.js";
import { defaultRules } from "../src/domain/rules/index.js";
import type { Alert, Notifier } from "../src/ports/index.js";

let w: World;
let watchtower: Watchtower;
const wtKey = Keypair.generate(); // in memory only
const alerts: Alert[] = [];
const notifier: Notifier = { notify: async (a) => void alerts.push(a) };
let coldStart: VaultFixture;

async function optIn(f: VaultFixture) {
  await w.veto.authorizeWatchtower(f.vault, f.owner, f.guardian, wtKey.publicKey);
}

async function waitForStatus(f: VaultFixture, status: "active" | "frozen", timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await w.veto.accounts.fetchVault(f.vault.address))!.status === status) return;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`vault did not become ${status} within ${timeoutMs}ms`);
}

beforeAll(async () => {
  w = await world();
  // The watchtower key pays its own freeze fees.
  await w.connection.confirmTransaction(await w.connection.requestAirdrop(wtKey.publicKey, 2e9), "confirmed");

  // Cold start: the attack happens BEFORE the watchtower is running.
  coldStart = await vaultFixture(w);
  await optIn(coldStart);
  await w.veto.requestWithdrawal(coldStart.vault.address, coldStart.owner, coldStart.attackerTokens, 900n * ONE);

  watchtower = new Watchtower(
    {
      source: new RpcEventSource(w.connection, VETO_PROGRAM_ID),
      directory: new RpcVaultDirectory(w.connection, w.veto.accounts, 0),
      activity: new InMemoryActivityStore(),
      engine: new RiskEngine(defaultRules()),
      defender: new SolanaDefender(w.veto, keypairSigner(wtKey)),
      notifier,
      checkpoints: new InMemoryCheckpointStore(),
      logger: silentLogger,
      clock: { now: Date.now },
    },
    { reconcileIntervalMs: 2_000 },
  );
  await watchtower.start();
});

afterAll(async () => {
  await watchtower?.stop();
});

describe("Watchtower on a live chain", () => {
  it("catches an attack that happened before it started (backfill)", async () => {
    await waitForStatus(coldStart, "frozen");
  });

  it("auto-freezes a live drain attempt and measures latency", async () => {
    const f = await vaultFixture(w);
    await optIn(f);

    const { request } = await w.veto.requestWithdrawal(f.vault.address, f.owner, f.attackerTokens, 1_000n * ONE);
    await waitForStatus(f, "frozen");

    // The attacker can no longer execute; the guardian can rescue.
    await w.veto.rescue(f.vault, f.guardian, f.safeTokens);
    expect(await w.veto.accounts.fetchRequest(request)).not.toBeNull();

    const alert = alerts.find((a) => a.vault === f.vault.address.toBase58() && a.assessment.action === "freeze");
    expect(alert?.defense?.ok).toBe(true);
    expect(alert!.defense!.latencyMs).toBeGreaterThan(0);
    const latency = watchtower.metrics.snapshot().latencyMs.detection_to_freeze;
    expect(latency?.count).toBeGreaterThanOrEqual(1);
    console.info(`detection-to-freeze latency (local validator): ${JSON.stringify(latency)}`);
  });

  it("leaves benign activity alone", async () => {
    const f = await vaultFixture(w);
    await optIn(f);
    await w.veto.requestWithdrawal(f.vault.address, f.owner, f.trustedTokens, 10n * ONE);
    await w.veto.withdrawTrusted(f.vault, f.owner, f.trustedTokens, 5n * ONE);

    await new Promise((r) => setTimeout(r, 5_000)); // > two reconcile cycles
    expect((await w.veto.accounts.fetchVault(f.vault.address))!.status).toBe("active");
    expect(alerts.filter((a) => a.vault === f.vault.address.toBase58())).toHaveLength(0);
  });

  it("only alerts for a vault that never authorized the watchtower", async () => {
    const f = await vaultFixture(w); // no opt-in
    await w.veto.requestWithdrawal(f.vault.address, f.owner, f.attackerTokens, 1_000n * ONE);

    const deadline = Date.now() + 20_000;
    let alert: Alert | undefined;
    while (!alert && Date.now() < deadline) {
      alert = alerts.find((a) => a.vault === f.vault.address.toBase58());
      await new Promise((r) => setTimeout(r, 300));
    }
    expect(alert?.assessment.action).toBe("alert-freeze-recommended");
    expect((await w.veto.accounts.fetchVault(f.vault.address))!.status).toBe("active");
  });
});
