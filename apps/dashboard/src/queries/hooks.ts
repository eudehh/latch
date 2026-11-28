//! Data fetching + synchronization. Every server-state read goes through here,
//! keyed by a single factory so mutations can invalidate precisely.

import { useWallet } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";

import type { Address, Reachability, VaultModel, WatchtowerService } from "@/contracts/models";
import { parseWatchTarget, type WatchTarget } from "@/domain/viewer";
import { useIntegrations } from "@/integrations/providers";

// The vault changes from other devices (guardian co-sign, watchtower freeze), so mutations here cannot be the only refresh.
const VAULT_POLL_MS = 5_000;

export const qk = {
  vault: (address: Address) => ["vault", address] as const,
  vaultsByOwner: (owner: Address) => ["vaults", "owner", owner] as const,
  vaultsByGuardian: (guardian: Address) => ["vaults", "guardian", guardian] as const,
  requests: (vault: Address) => ["requests", vault] as const,
  activity: (vault: Address) => ["activity", vault] as const,
  rpc: () => ["rpc"] as const,
  watchtower: () => ["watchtower"] as const,
  alerts: (vault?: Address) => ["alerts", vault ?? "all"] as const,
  watch: (target: WatchTarget) => ["watch", target.kind, target.address] as const,
  watchtowerMetrics: () => ["watchtower", "metrics"] as const,
};

/** The read-only watch target from `?vault=` / `?owner=`, or null for the connected wallet's own view. */
export function useWatchTarget(): WatchTarget | null {
  const params = useSearchParams();
  return parseWatchTarget(params);
}

/**
 * The vault the current page is about: the watched one in read-only mode, otherwise
 * the connected wallet's own. Resolution is a separate query so the vault itself keeps
 * the shared `qk.vault` key that mutations invalidate.
 */
export function useSubjectVault() {
  const { reads, config } = useIntegrations();
  const target = useWatchTarget();
  const owner = useConnectedAddress();
  const resolved = useQuery({
    queryKey: target ? qk.watch(target) : ["watch", "none"],
    queryFn: async () => {
      if (!target) return null;
      const asOwner = config.mint ? reads.vaultAddressFor(target.address, config.mint) : null;
      const order = target.kind === "vault" ? [target.address, asOwner] : [asOwner, target.address];
      for (const address of order) {
        if (address && (await reads.getVault(address))) return address;
      }
      return null;
    },
    enabled: target !== null,
  });
  const own = owner && config.mint ? reads.vaultAddressFor(owner, config.mint) : null;
  const address = target ? (resolved.data ?? null) : own;
  const vault = useQuery({
    queryKey: qk.vault(address ?? "none"),
    queryFn: () => reads.getVault(address as string),
    enabled: address !== null,
    refetchInterval: VAULT_POLL_MS,
  });
  const watching = target !== null;
  const resolving = watching && resolved.isPending;
  return {
    watching,
    target,
    vault: vault.data ?? null,
    isPending: resolving || (address !== null && vault.isPending),
    isError: resolved.isError || vault.isError,
    /** No address to look up: not watching and no wallet connected. */
    idle: !watching && own === null,
    refetch: () => {
      void resolved.refetch();
      void vault.refetch();
    },
  };
}


/** The connected wallet's address, or null. The ONLY source of "who is connected". */
export function useConnectedAddress(): Address | null {
  return useWallet().publicKey?.toBase58() ?? null;
}

/** The connected wallet's own vault for the supported mint (null = no vault). */
export function useOwnVault() {
  const { reads, config } = useIntegrations();
  const owner = useConnectedAddress();
  const address = owner && config.mint ? reads.vaultAddressFor(owner, config.mint) : null;
  return useQuery({
    queryKey: qk.vault(address ?? "none"),
    queryFn: () => reads.getVault(address!),
    enabled: address !== null,
    refetchInterval: VAULT_POLL_MS,
  });
}

/** Vaults this wallet guards ("one guardian, many wallets"). */
export function useGuardedVaults() {
  const { reads } = useIntegrations();
  const wallet = useConnectedAddress();
  return useQuery({
    queryKey: qk.vaultsByGuardian(wallet ?? "none"),
    queryFn: () => reads.listVaultsByGuardian(wallet!),
    enabled: wallet !== null,
  });
}

export function useRequests(vault: VaultModel | null | undefined) {
  const { reads } = useIntegrations();
  return useQuery({
    queryKey: qk.requests(vault?.address ?? "none"),
    queryFn: () => reads.listRequests(vault!),
    enabled: !!vault,
    refetchInterval: 15_000,
  });
}

export function useActivity(vault: Address | null | undefined) {
  const { reads } = useIntegrations();
  return useQuery({
    queryKey: qk.activity(vault ?? "none"),
    queryFn: () => reads.getActivity(vault!),
    enabled: !!vault,
  });
}

export function useRpcReachability(): Reachability {
  const { reads } = useIntegrations();
  const q = useQuery({ queryKey: qk.rpc(), queryFn: () => reads.ping(), refetchInterval: 20_000, retry: 0 });
  return q.isPending ? "checking" : q.isError ? "unreachable" : "reachable";
}

export function useWatchtowerService(): WatchtowerService {
  const { watchtower } = useIntegrations();
  const q = useQuery({ queryKey: qk.watchtower(), queryFn: () => watchtower.getService(), refetchInterval: 20_000 });
  return q.data ?? { state: "checking" };
}

export interface WatchtowerMetrics {
  counters: Record<string, number>;
  latencyMs: Record<string, { count: number; p50: number; p95: number; max: number }>;
}

/** Service-wide counters from `/metrics`: they describe the watchtower, not one vault. */
export function useWatchtowerMetrics() {
  const { config } = useIntegrations();
  return useQuery({
    queryKey: qk.watchtowerMetrics(),
    queryFn: async (): Promise<WatchtowerMetrics> => {
      const res = await fetch(`${config.watchtowerHttp}/metrics`, { signal: AbortSignal.timeout(3_000) });
      if (!res.ok) throw new Error("Watchtower metrics unavailable.");
      return (await res.json()) as WatchtowerMetrics;
    },
    enabled: config.watchtower !== null,
    refetchInterval: 20_000,
    retry: 0,
  });
}

export function useAlerts(vault?: Address) {
  const { alerts } = useIntegrations();
  const q = useQuery({ queryKey: qk.alerts(vault), queryFn: () => alerts.list(vault) });
  return { ...q, isSample: alerts.isSample };
}
