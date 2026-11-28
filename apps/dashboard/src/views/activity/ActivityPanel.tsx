"use client";

import { DashboardCard } from "@/components/latch/DashboardCard";
import { EmptyState } from "@/components/latch/EmptyState";
import { ErrorState } from "@/components/latch/ErrorState";
import { LoadingCard } from "@/components/latch/LoadingCard";
import { PageContainer } from "@/components/latch/PageContainer";
import { PageIntro } from "@/components/latch/PageIntro";
import type { VaultModel } from "@/contracts/models";
import { newestActivity } from "@/domain/withdrawal";
import { useActivity } from "@/queries/hooks";
import { useNow } from "@/views/shared/use-now";

import { ActivityRow } from "./ActivityRow";

export function ActivityPanel({ vault }: { vault: VaultModel }) {
  const activity = useActivity(vault.address);
  const now = useNow();
  return (
    <PageContainer>
      <PageIntro
        title="Vault activity"
        meta={<span>Confirmed program events, newest first, from the latest 25 vault transactions the network returns.</span>}
      />
      {activity.isError ? (
        <DashboardCard>
          <ErrorState title="Couldn't load activity" onRetry={() => void activity.refetch()}>
            Events are unavailable. Check the connection and try again.
          </ErrorState>
        </DashboardCard>
      ) : activity.isPending ? (
        <LoadingCard label="Loading activity" rows={5} />
      ) : activity.data.length === 0 ? (
        <DashboardCard>
          <EmptyState title="No recorded events">No program events were found in the recent transactions returned by the network.</EmptyState>
        </DashboardCard>
      ) : (
        <DashboardCard className="px-0 pb-0">
          <div className="no-scrollbar overflow-x-auto">
            <table className="w-full min-w-200 table-fixed text-left">
              <thead>
                <tr className="h-12 text-sm text-muted-foreground">
                  <th className="w-[11%] px-4 font-medium">When</th>
                  <th className="w-[37%] px-4 font-medium">Event</th>
                  <th className="w-[19%] px-4 font-medium">Actor</th>
                  <th className="w-[19%] px-4 font-medium">Counterparty</th>
                  <th className="w-[14%] px-4 text-right font-medium">Proof</th>
                </tr>
              </thead>
              <tbody>
                {newestActivity(activity.data).map((event) => (
                  <ActivityRow key={event.id} event={event} vault={vault} now={now} />
                ))}
              </tbody>
            </table>
          </div>
        </DashboardCard>
      )}
    </PageContainer>
  );
}
