import { Skeleton } from "@/components/ui/skeleton";

import { DashboardCard } from "./DashboardCard";

export function LoadingCard({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <DashboardCard role="status" aria-label={label} aria-busy="true" className="flex flex-col gap-3">
      <Skeleton className="h-5 w-1/3" />
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </DashboardCard>
  );
}
