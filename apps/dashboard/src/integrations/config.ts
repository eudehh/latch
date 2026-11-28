//! Public runtime configuration (NEXT_PUBLIC_* only: compiled into the bundle, never secret).

import { PublicKey } from "@solana/web3.js";

import type { Cluster } from "@/contracts/models";

export interface AppConfig {
  cluster: Cluster;
  rpcUrl: string;
  /** Set when RPC goes through this app's proxy, which cannot carry websocket subscriptions. */
  wsUrl?: string;
  /** The single supported mint, or null when not configured yet. */
  mint: string | null;
  mintSymbol: string;
  mintDecimals: number;
  /** Public key of the Watchtower service this app knows about. */
  watchtower: string | null;
  /** Base URL of the Watchtower HTTP API (proxied by a Next rewrite by default). */
  watchtowerHttp: string;
  /** Problems the UI should surface as "setup needed" instead of failing silently. */
  issues: string[];
}

type Env = Record<string, string | undefined>;

const PUBLIC_RPC: Record<Cluster, string> = { devnet: "https://api.devnet.solana.com", localnet: "http://127.0.0.1:8899" };
const PUBLIC_WS: Record<Cluster, string> = { devnet: "wss://api.devnet.solana.com", localnet: "ws://127.0.0.1:8900" };

// Next inlines NEXT_PUBLIC_* only for static `process.env.NAME` reads, so each one is listed.
const PUBLIC_ENV: Env = {
  NEXT_PUBLIC_SOLANA_CLUSTER: process.env.NEXT_PUBLIC_SOLANA_CLUSTER,
  NEXT_PUBLIC_RPC_URL: process.env.NEXT_PUBLIC_RPC_URL,
  NEXT_PUBLIC_VETO_MINT: process.env.NEXT_PUBLIC_VETO_MINT,
  NEXT_PUBLIC_MINT_SYMBOL: process.env.NEXT_PUBLIC_MINT_SYMBOL,
  NEXT_PUBLIC_MINT_DECIMALS: process.env.NEXT_PUBLIC_MINT_DECIMALS,
  NEXT_PUBLIC_WATCHTOWER_PUBKEY: process.env.NEXT_PUBLIC_WATCHTOWER_PUBKEY,
  NEXT_PUBLIC_WATCHTOWER_HTTP: process.env.NEXT_PUBLIC_WATCHTOWER_HTTP,
};

export function readConfig(env: Env = PUBLIC_ENV): AppConfig {
  const issues: string[] = [];
  const cluster: Cluster = env.NEXT_PUBLIC_SOLANA_CLUSTER === "devnet" ? "devnet" : "localnet";
  const configured = env.NEXT_PUBLIC_RPC_URL || PUBLIC_RPC[cluster];
  // A path such as "/api/rpc" targets this app's server-side proxy, which keeps the provider key off the client.
  const proxied = configured.startsWith("/");
  const rpcUrl = !proxied ? configured : typeof window === "undefined" ? PUBLIC_RPC[cluster] : `${window.location.origin}${configured}`;

  const mint = validKey(env.NEXT_PUBLIC_VETO_MINT);
  if (!mint) issues.push("No supported token mint is configured (NEXT_PUBLIC_VETO_MINT).");
  const watchtower = validKey(env.NEXT_PUBLIC_WATCHTOWER_PUBKEY);

  const decimals = Number(env.NEXT_PUBLIC_MINT_DECIMALS ?? 6);
  return {
    cluster,
    rpcUrl,
    wsUrl: proxied ? PUBLIC_WS[cluster] : undefined,
    mint,
    mintSymbol: env.NEXT_PUBLIC_MINT_SYMBOL || "TOKEN",
    mintDecimals: Number.isInteger(decimals) && decimals >= 0 && decimals <= 18 ? decimals : 6,
    watchtower,
    watchtowerHttp: env.NEXT_PUBLIC_WATCHTOWER_HTTP || "/watchtower",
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
