import type { ComponentType, ReactNode } from "react";

import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

import { MetricBars } from "./MetricBars";

export interface KpiCardProps {
  label: string;
  icon: ComponentType<{ className?: string }>;
  value: ReactNode;
  suffix?: string;
  detail: ReactNode;
  bars?: { values: readonly bigint[]; className: string; label: string } | null;
  loading?: boolean;
  highlight?: boolean;
}

export function KpiCard({ label, icon: Icon, value, suffix, detail, bars, loading, highlight }: KpiCardProps) {
  return (
    <article className={cn("flex h-34.5 min-w-0 flex-col justify-between rounded-xl border p-4 text-card-foreground", highlight ? "border-transparent bg-lavender" : "border-border bg-card")}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-xs leading-[1.5] font-medium text-muted-foreground">{label}</h2>
        <Icon className="size-5 shrink-0 text-indigo" />
      </div>
      <div className="flex items-end gap-1.5">
        <div className="min-w-0 flex-1">
          {loading ? (
            <Skeleton className="h-7 w-2/3" />
          ) : (
            <p className="truncate text-[2rem] leading-none font-normal tracking-[-0.03em] text-foreground">
              {value}
              {suffix ? <span className="ml-1 text-lg text-muted-foreground">{suffix}</span> : null}
            </p>
          )}
          <div className="mt-3 flex min-w-0 items-center gap-1 truncate font-mono text-xs text-muted-foreground">{detail}</div>
        </div>
        {bars ? <MetricBars {...bars} /> : null}
      </div>
    </article>
  );
}
