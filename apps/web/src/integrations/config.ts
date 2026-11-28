//! Public runtime configuration (VITE_* only: compiled into the bundle, never secret).

import { PublicKey } from "@solana/web3.js";

import type { Cluster } from "@/contracts/models";

export interface AppConfig {
  cluster: Cluster;
  rpcUrl: string;
  /** The single supported mint, or null when not configured yet. */
  mint: string | null;
  mintSymbol: string;
  mintDecimals: number;
  /** Public key of the Watchtower service this app knows about. */
  watchtower: string | null;
  /** Base URL of the Watchtower HTTP API (dev: proxied by Vite). */
  watchtowerHttp: string;
  /** Problems the UI should surface as "setup needed" instead of failing silently. */
  issues: string[];
}

type Env = Record<string, string | undefined>;

export function readConfig(env: Env = import.meta.env as unknown as Env): AppConfig {
  const issues: string[] = [];
  const cluster: Cluster = env.VITE_SOLANA_CLUSTER === "devnet" ? "devnet" : "localnet";
  const rpcUrl = env.VITE_RPC_URL || (cluster === "devnet" ? "https://api.devnet.solana.com" : "http://127.0.0.1:8899");

  const mint = validKey(env.VITE_VETO_MINT);
  if (!mint) issues.push("No supported token mint is configured (VITE_VETO_MINT).");
  const watchtower = validKey(env.VITE_WATCHTOWER_PUBKEY);

  const decimals = Number(env.VITE_MINT_DECIMALS ?? 6);
  return {
    cluster,
    rpcUrl,
    mint,
    mintSymbol: env.VITE_MINT_SYMBOL || "TOKEN",
    mintDecimals: Number.isInteger(decimals) && decimals >= 0 && decimals <= 18 ? decimals : 6,
    watchtower,
    watchtowerHttp: env.VITE_WATCHTOWER_HTTP || "/watchtower",
    issues,
  };
}

function validKey(v: string | undefined): string | null {
  if (!v) return null;
  try {
    return new PublicKey(v).toBase58();
  } catch {
    return null;
  }
}

export function explorerUrl(cfg: Pick<AppConfig, "cluster" | "rpcUrl">, kind: "tx" | "address", id: string): string {
  const cluster =
    cfg.cluster === "devnet" ? "cluster=devnet" : `cluster=custom&customUrl=${encodeURIComponent(cfg.rpcUrl)}`;
  return `https://explorer.solana.com/${kind}/${id}?${cluster}`;
}
