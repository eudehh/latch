import { HourglassIcon } from "lucide-react";

import { CardHeader } from "@/components/latch/CardHeader";
import { CardLink } from "@/components/latch/CardLink";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { EmptyState } from "@/components/latch/EmptyState";
import { ErrorState } from "@/components/latch/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import type { RequestModel, VaultModel } from "@/contracts/models";

import { RequestTableRow } from "./RequestTableRow";
import { RequestMobileRow } from "./RequestMobileRow";

export interface RequestsTableCardProps {
  vault: VaultModel;
  requests: RequestModel[] | undefined;
  isError: boolean;
  onRetry: () => void;
  now: number;
  limit?: number;
}

export function RequestsTableCard({ vault, requests, isError, onRetry, now, limit = 6 }: RequestsTableCardProps) {
  const rows = requests ? [...requests].sort((a, b) => b.requestedAt - a.requestedAt).slice(0, limit) : [];
  return (
    <DashboardCard className="flex flex-col gap-4 px-0 pb-0">
      <CardHeader className="px-4" title="Withdrawal requests" action={<CardLink href="/app/requests">View all</CardLink>} />
      {isError ? (
        <ErrorState title="Requests could not be loaded" onRetry={onRetry}>
          Request state is unavailable. Try again before taking action.
        </ErrorState>
      ) : !requests ? (
        <div className="flex flex-col gap-2 px-4 pb-4" aria-busy="true" aria-label="Loading requests">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon={HourglassIcon} title="No withdrawal requests">
          Withdrawals to untrusted destinations, or above the instant limit, wait here through the timelock.
        </EmptyState>
      ) : (
        <>
          <ul aria-label="Withdrawal requests" className="md:hidden">
            {rows.map((request) => <RequestMobileRow key={request.address} request={request} vault={vault} now={now} />)}
          </ul>
          <div className="hidden md:block">
            <table className="w-full table-fixed text-left">
              <thead>
                <tr className="h-12 text-sm font-medium text-muted-foreground">
                  <th className="w-[18%] px-3 lg:px-4 font-medium">Requested</th>
                  <th className="w-[21%] px-3 lg:px-4 font-medium">Amount</th>
                  <th className="w-[22%] px-3 lg:px-4 font-medium">Destination</th>
                  <th className="w-[18%] px-3 font-medium lg:px-4">Unlocks</th>
                  <th className="w-[21%] px-3 lg:px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((request) => (
                  <RequestTableRow key={request.address} request={request} vault={vault} now={now} />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </DashboardCard>
  );
}
