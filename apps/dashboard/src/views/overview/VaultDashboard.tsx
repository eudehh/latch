"use client";

import { useState } from "react";

import { PageContainer } from "@/components/latch/PageContainer";
import type { VaultModel } from "@/contracts/models";
import { vaultCapabilities } from "@/domain/capabilities";
import { instantWindow } from "@/domain/overview";
import { protectionState } from "@/domain/protection";
import { useIntegrations } from "@/integrations/providers";
import { useActivity, useRequests, useWatchtowerService } from "@/queries/hooks";
import { DepositDialog } from "@/views/deposit/DepositDialog";
import { FreezeConfirmDialog } from "@/views/emergency/FreezeConfirmDialog";
import type { VaultAccess } from "@/views/shared/SubjectVaultView";
import { useNow } from "@/views/shared/use-now";
import { useVaultWindow } from "@/views/shared/use-vault-window";
import { WithdrawDialog } from "@/views/withdraw/WithdrawDialog";

import { OverviewHeader } from "./OverviewHeader";
import { OverviewKpis } from "./OverviewKpis";
import { PolicyUsageCard } from "./PolicyUsageCard";
import { RequestsTableCard } from "./RequestsTableCard";
import { WatchersCard } from "./WatchersCard";

type Dialog = "deposit" | "withdraw" | "freeze" | null;

export function VaultDashboard({ vault, access }: { vault: VaultModel; access: VaultAccess }) {
  const { config } = useIntegrations();
  const requests = useRequests(vault);
  const activity = useActivity(vault.address);
  const service = useWatchtowerService();
  const spending = useVaultWindow(vault);
  const now = useNow();
  const [dialog, setDialog] = useState<Dialog>(null);
  const caps = vaultCapabilities(access.wallet, vault);
  const state = protectionState(vault, requests.data ?? []);
  const window = spending.data ? instantWindow(vault, spending.data.window, now) : null;
  const spent = spending.remaining === null ? null : vault.policy.dailyLimit.raw - spending.remaining;
  const close = () => setDialog(null);

  return (
    <PageContainer>
      <OverviewHeader
        vault={vault}
        state={state}
        activity={activity.data}
        watching={access.watching}
        isOwner={access.wallet === vault.owner}
        caps={caps}
        gate={access.gate}
        onDeposit={() => setDialog("deposit")}
        onWithdraw={() => setDialog("withdraw")}
        onFreeze={() => setDialog("freeze")}
      />
      <OverviewKpis
        vault={vault}
        window={window}
        requests={requests.data}
        activity={activity.data}
        service={service}
        knownWatchtower={config.watchtower}
        now={now}
      />
      <section className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,25rem)]">
        <RequestsTableCard vault={vault} requests={requests.data} isError={requests.isError} onRetry={() => void requests.refetch()} now={now} />
        <div className="grid min-w-0 gap-6 self-start">
          <WatchersCard vault={vault} wallet={access.wallet} service={service} knownWatchtower={config.watchtower} />
          <PolicyUsageCard vault={vault} spent={spent} />
        </div>
      </section>
      {dialog === "deposit" ? <DepositDialog open vault={vault} onClose={close} /> : null}
      {dialog === "withdraw" ? <WithdrawDialog open vault={vault} onClose={close} /> : null}
      {dialog === "freeze" ? <FreezeConfirmDialog open vault={vault} onClose={close} /> : null}
    </PageContainer>
  );
}
