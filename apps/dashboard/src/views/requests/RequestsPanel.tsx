"use client";

import { LoadingCard } from "@/components/latch/LoadingCard";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { ErrorState } from "@/components/latch/ErrorState";
import { PageContainer } from "@/components/latch/PageContainer";
import { PageIntro } from "@/components/latch/PageIntro";
import type { VaultModel } from "@/contracts/models";
import { formatAmount } from "@/domain/amount";
import { useRequests } from "@/queries/hooks";
import type { VaultAccess } from "@/views/shared/SubjectVaultView";

import { RequestsList } from "./RequestsList";

export function RequestsPanel({ vault, access }: { vault: VaultModel; access: VaultAccess }) {
  const requests = useRequests(vault);
  return (
    <PageContainer>
      <PageIntro
        title="Withdrawal requests"
        meta={
          <span>
            Delayed requests reserve tokens ({formatAmount(vault.outstanding)} now). No tokens move until a request executes. Anyone can execute an eligible
            request; the owner can cancel here.
          </span>
        }
      />
      {requests.isError ? (
        <DashboardCard>
          <ErrorState title="Couldn't load requests" onRetry={() => void requests.refetch()}>
            Request state is unavailable. Try again before taking action.
          </ErrorState>
        </DashboardCard>
      ) : requests.isPending ? (
        <LoadingCard label="Loading requests" />
      ) : (
        <RequestsList key={vault.address} vault={vault} requests={requests.data} access={access} />
      )}
    </PageContainer>
  );
}
