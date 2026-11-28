//! Data fetching + synchronization. Every server-state read goes through here,
//! keyed by a single factory so mutations can invalidate precisely.

import { useWallet } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";

import type { Address, Reachability, VaultModel, WatchtowerService } from "@/contracts/models";
import { useIntegrations } from "@/integrations/providers";

export const qk = {
  vault: (address: Address) => ["vault", address] as const,
  vaultsByOwner: (owner: Address) => ["vaults", "owner", owner] as const,
  vaultsByGuardian: (guardian: Address) => ["vaults", "guardian", guardian] as const,
  requests: (vault: Address) => ["requests", vault] as const,
  activity: (vault: Address) => ["activity", vault] as const,
  rpc: () => ["rpc"] as const,
  watchtower: () => ["watchtower"] as const,
  alerts: (vault?: Address) => ["alerts", vault ?? "all"] as const,
};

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

export function useAlerts(vault?: Address) {
  const { alerts } = useIntegrations();
  const q = useQuery({ queryKey: qk.alerts(vault), queryFn: () => alerts.list(vault) });
  return { ...q, isSample: alerts.isSample };
}
