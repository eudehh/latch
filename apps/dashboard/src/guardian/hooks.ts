import { PublicKey } from "@solana/web3.js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";
import { messageFor } from "@/queries/use-transaction";

export const AIRDROP_LAMPORTS = 1_000_000_000;

export const solBalanceKey = (address: string) => ["sol-balance", address] as const;

/** Vaults guarded by this key (it is not the wallet-adapter wallet, so `useGuardedVaults` does not apply). */
export function useVaultsGuardedBy(guardian: string) {
  const { reads } = useIntegrations();
  return useQuery({
    queryKey: qk.vaultsByGuardian(guardian),
    queryFn: () => reads.listVaultsByGuardian(guardian),
    refetchInterval: 15_000,
  });
}

export function useSolBalance(address: string) {
  const { veto } = useIntegrations();
  return useQuery({
    queryKey: solBalanceKey(address),
    queryFn: () => veto.connection.getBalance(new PublicKey(address), "confirmed"),
    refetchInterval: 20_000,
  });
}

export function useAirdrop(address: string) {
  const { veto } = useIntegrations();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const signature = await veto.connection.requestAirdrop(new PublicKey(address), AIRDROP_LAMPORTS);
      await veto.connection.confirmTransaction(signature, "confirmed");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: solBalanceKey(address) }),
  });
}

export function airdropMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : "";
  if (/429|rate|limit|too many/i.test(msg)) return "The faucet is rate limited right now. Wait a minute and try again.";
  if (/airdrop|faucet/i.test(msg)) return "The faucet could not send SOL. Try again shortly.";
  return messageFor(err);
}
