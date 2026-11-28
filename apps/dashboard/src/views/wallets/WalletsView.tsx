"use client";

import { DashboardCard } from "@/components/latch/DashboardCard";
import { ErrorState } from "@/components/latch/ErrorState";
import { LoadingCard } from "@/components/latch/LoadingCard";
import { PageContainer } from "@/components/latch/PageContainer";
import { useConnectedAddress, useSubjectVault } from "@/queries/hooks";
import { ConnectGate } from "@/views/shared/ConnectGate";

import { WalletsPanel } from "./WalletsPanel";

export function WalletsView() {
  const connected = useConnectedAddress();
  const subject = useSubjectVault();
  const wallet = subject.watching ? (subject.vault?.owner ?? subject.target?.address ?? null) : connected;

  if (subject.isError) {
    return (
      <PageContainer>
        <DashboardCard>
          <ErrorState title="Couldn't read the vaults" onRetry={subject.refetch}>
            The network didn&apos;t answer. Nothing was changed.
          </ErrorState>
        </DashboardCard>
      </PageContainer>
    );
  }
  if (subject.isPending) {
    return (
      <PageContainer>
        <LoadingCard label="Loading vaults" />
      </PageContainer>
    );
  }
  if (!wallet) {
    return (
      <PageContainer>
        <ConnectGate />
      </PageContainer>
    );
  }
  return <WalletsPanel key={wallet} wallet={wallet} own={subject.vault} watching={subject.watching} />;
}
