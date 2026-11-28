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
    <article className={cn("flex min-h-36 min-w-0 flex-col justify-between gap-4 rounded-xl border p-4 text-card-foreground last:col-span-full @min-[36rem]:last:col-span-1", highlight ? "col-span-full border-transparent bg-lavender @min-[36rem]:col-span-1" : "border-border bg-card")}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-xs leading-[1.5] font-medium text-muted-foreground">{label}</h2>
        <Icon className="size-5 shrink-0 text-indigo" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-end gap-2">
        {loading ? (
          <Skeleton className="h-7 w-2/3" />
        ) : (
          <p className="flex flex-wrap items-baseline gap-x-1 gap-y-1 text-2xl leading-tight font-normal tracking-[-0.03em] text-foreground @min-[36rem]:text-[2rem]">
            <span className="min-w-0 wrap-anywhere">{value}</span>
            {suffix ? <span className="text-sm whitespace-nowrap text-muted-foreground @min-[36rem]:text-lg">{suffix}</span> : null}
          </p>
        )}
        <div className="flex min-h-9 min-w-0 items-end justify-between gap-3">
          <div className="min-w-0 flex-1 font-mono text-xs leading-relaxed wrap-anywhere text-muted-foreground">{detail}</div>
          {bars ? <MetricBars {...bars} /> : null}
        </div>
      </div>
    </article>
  );
}
