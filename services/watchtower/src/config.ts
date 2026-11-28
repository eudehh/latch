//! Configuration from environment variables, validated up front (fail fast).
//! Secrets policy:
//! - The watchtower keypair is read from a FILE PATH, never from an env value,
//!   and the file must live outside any git working tree with 0600-style perms.
//! - RPC and webhook URLs often embed API keys; they are never logged.

import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

import { Keypair } from "@solana/web3.js";

import { parseShard, type Shard } from "./application/sharding.js";

export interface Config {
  rpcUrl: string;
  wsUrl?: string;
  keypairPath?: string;
  webhookUrl?: string;
  shard: Shard;
  httpHost: string;
  httpPort: number;
  dataDir: string;
  concurrency: number;
  reconcileIntervalMs: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const rpcUrl = required(env, "VETO_RPC_URL");
  return {
    rpcUrl,
    wsUrl: env.VETO_WS_URL || undefined,
    keypairPath: env.VETO_WATCHTOWER_KEYPAIR || undefined,
    webhookUrl: env.VETO_WEBHOOK_URL || undefined,
    shard: parseShard(env.VETO_SHARD),
    httpHost: env.VETO_HTTP_HOST || "127.0.0.1",
    httpPort: int(env, "VETO_HTTP_PORT", 9464),
    dataDir: env.VETO_DATA_DIR || ".watchtower-data",
    concurrency: int(env, "VETO_CONCURRENCY", 16),
    reconcileIntervalMs: int(env, "VETO_RECONCILE_MS", 30_000),
  };
}

/** Loads the restricted watchtower key with safety checks. The secret never leaves this function except inside the Keypair. */
export function loadWatchtowerKeypair(path: string): Keypair {
  const abs = resolve(path);
  if (!existsSync(abs)) throw new Error("watchtower keypair file not found (check VETO_WATCHTOWER_KEYPAIR)");

  const repo = findGitRoot(dirname(abs));
  if (repo) {
    throw new Error(
      `refusing to use a keypair inside a git working tree (${repo}). ` +
        "Move it outside the repository, e.g. ~/.config/veto/watchtower.json",
    );
  }
  const mode = statSync(abs).mode & 0o777;
  if (mode & 0o077) {
    throw new Error(`keypair file permissions are too open (${mode.toString(8)}); run: chmod 600 <file>`);
  }

  let bytes: unknown;
  try {
    bytes = JSON.parse(readFileSync(abs, "utf8"));
  } catch {
    throw new Error("watchtower keypair file is not valid JSON"); // never echo the content
  }
  if (!Array.isArray(bytes) || bytes.length !== 64) throw new Error("watchtower keypair must be a 64-byte JSON array");
  return Keypair.fromSecretKey(Uint8Array.from(bytes as number[]));
}

export function findGitRoot(start: string): string | null {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(join(dir, ".git"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function required(env: NodeJS.ProcessEnv, key: string): string {
  const v = env[key];
  if (!v) throw new Error(`missing required env ${key}`);
  return v;
}

function int(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const raw = env[key];
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0) throw new Error(`${key} must be a non-negative integer`);
  return n;
}
