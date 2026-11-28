import { cn } from "@/lib/utils";

/** Six daily totals from real on-chain events; the caller draws nothing when there are none. */
export function MetricBars({ values, className, label }: { values: readonly bigint[]; className: string; label: string }) {
  const max = values.reduce((m, v) => (v > m ? v : m), 1n);
  return (
    <div role="img" aria-label={label} title={label} className="flex h-7.5 w-10 shrink-0 items-end justify-between">
      {values.map((value, index) => (
        <span
          key={index}
          className={cn("w-1.25 rounded-t-sm", value === 0n ? "bg-muted" : className)}
          style={{ height: `${value === 0n ? 8 : Math.max(12, Number((value * 100n) / max))}%` }}
        />
      ))}
    </div>
  );
}
