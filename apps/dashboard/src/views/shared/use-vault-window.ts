import { PublicKey } from "@solana/web3.js";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import type { VaultModel } from "@/contracts/models";
import { amount } from "@/domain/amount";
import { remainingInstantLimit } from "@/domain/withdrawal";
import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";

export function useVaultWindow(vault: VaultModel) {
  const { veto } = useIntegrations();
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1_000));
  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1_000)), 1_000);
    return () => clearInterval(timer);
  }, []);
  const query = useQuery({
    queryKey: [...qk.vault(vault.address), "window"],
    queryFn: async () => {
      const account = await veto.accounts.fetchVault(new PublicKey(vault.address));
      if (!account) throw new Error("The vault could not be read.");
      return { limit: account.policy.dailyLimit, window: account.window };
    },
    refetchInterval: 15_000,
  });
  return {
    ...query,
    remaining: query.data ? remainingInstantLimit({
      ...vault,
      windowStartedAt: query.data.window.startedAt,
      windowSpent: amount(query.data.window.spent, vault.windowSpent),
      policy: { ...vault.policy, dailyLimit: amount(query.data.limit, vault.policy.dailyLimit) },
    }, now) : null,
  };
}
