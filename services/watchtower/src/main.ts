//! Composition root: the only file that knows which adapters implement which port.

import { join } from "node:path";

import { Connection } from "@solana/web3.js";
import { keypairSigner, Veto, VETO_PROGRAM_ID } from "@veto/sdk";

import { FileCheckpointStore } from "./adapters/memory/checkpoint-store.js";
import { InMemoryActivityStore } from "./adapters/memory/activity-store.js";
import { startHttpServer } from "./adapters/http/server.js";
import { JsonLogger } from "./adapters/logger.js";
import { CompositeNotifier, LogNotifier, WebhookNotifier } from "./adapters/notify/notifiers.js";
import { NoopDefender, SolanaDefender } from "./adapters/solana/defender.js";
import { RpcEventSource } from "./adapters/solana/rpc-event-source.js";
import { RpcVaultDirectory } from "./adapters/solana/vault-directory.js";
import { Watchtower } from "./application/watchtower.js";
import { loadConfig, loadWatchtowerKeypair } from "./config.js";
import { RiskEngine } from "./domain/engine.js";
import { defaultRules } from "./domain/rules/index.js";
import type { Notifier } from "./ports/index.js";

async function main() {
  const cfg = loadConfig();
  const logger = new JsonLogger({ service: "watchtower", shard: `${cfg.shard.index}/${cfg.shard.count}` });

  const connection = new Connection(cfg.rpcUrl, { commitment: "confirmed", wsEndpoint: cfg.wsUrl });
  const veto = new Veto(connection);

  const defender = cfg.keypairPath
    ? new SolanaDefender(veto, keypairSigner(loadWatchtowerKeypair(cfg.keypairPath)))
    : new NoopDefender();

  const notifiers: Notifier[] = [new LogNotifier(logger)];
  if (cfg.webhookUrl) notifiers.push(new WebhookNotifier(cfg.webhookUrl));

  const watchtower = new Watchtower(
    {
      source: new RpcEventSource(connection, VETO_PROGRAM_ID),
      directory: new RpcVaultDirectory(connection, veto.accounts),
      activity: new InMemoryActivityStore(),
      engine: new RiskEngine(defaultRules()),
      defender,
      notifier: new CompositeNotifier(notifiers, logger),
      checkpoints: new FileCheckpointStore(join(cfg.dataDir, `checkpoint-${cfg.shard.index}.json`)),
      logger,
      clock: { now: Date.now },
    },
    { shard: cfg.shard, concurrency: cfg.concurrency, reconcileIntervalMs: cfg.reconcileIntervalMs },
  );

  await watchtower.start();
  const http = await startHttpServer(watchtower, cfg.httpPort, cfg.httpHost);
  logger.info("http listening", { port: cfg.httpPort });

  const shutdown = async (signal: string) => {
    logger.info("shutting down", { signal });
    http.close();
    await watchtower.stop();
    process.exit(0);
  };
  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((err: unknown) => {
  // Message only: never dump objects that might carry config values.
  process.stderr.write(`watchtower failed to start: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
