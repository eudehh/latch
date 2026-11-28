import type { ComponentType } from "react";

import { cn } from "@/lib/utils";

export interface UsageRowProps {
  label: string;
  value: string;
  unit: string;
  icon: ComponentType<{ className?: string }>;
  /** 0..100. Omitted for settings that are not a quantity in use. */
  percent?: number;
  barClassName?: string;
  withDivider: boolean;
}

export function UsageRow({ label, value, unit, icon: Icon, percent, barClassName = "bg-indigo", withDivider }: UsageRowProps) {
  return (
    <div className={cn("flex gap-4", withDivider && "border-t border-border pt-6")}>
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-lavender text-indigo">
        <Icon className="size-4.5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-col items-start gap-1 text-sm leading-relaxed">
          <span className="font-medium text-foreground">{label}</span>
          <span className="wrap-anywhere text-muted-foreground">
            <span className="font-medium text-foreground/80">{value} </span>
            {unit}
          </span>
        </div>
        {percent !== undefined ? (
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
            role="meter"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <span className={cn("usage-progress block h-full rounded-full", barClassName)} style={{ width: `${percent}%` }} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
