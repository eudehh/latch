"use client";

import { HistoryIcon } from "lucide-react";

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
          <EmptyState icon={HistoryIcon} title="No recorded events">No program events were found in the recent transactions returned by the network.</EmptyState>
        </DashboardCard>
      ) : (
        <DashboardCard className="px-0 pt-0 pb-0 md:pt-4">
          <div className="relative min-w-0">
            <table className="block w-full text-left md:table md:table-fixed">
              <thead className="hidden md:table-header-group">
                <tr className="h-12 text-sm text-muted-foreground">
                  <th scope="col" className="w-[11%] px-2 font-medium lg:px-4">When</th>
                  <th scope="col" className="w-[27%] px-2 font-medium lg:px-4">Event</th>
                  <th scope="col" className="w-[21%] px-2 font-medium lg:px-4">Actor</th>
                  <th scope="col" className="w-[22%] px-2 font-medium lg:px-4">Counterparty</th>
                  <th scope="col" className="w-[19%] px-2 text-right font-medium lg:px-4">Proof</th>
                </tr>
              </thead>
              <tbody className="block md:table-row-group">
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
