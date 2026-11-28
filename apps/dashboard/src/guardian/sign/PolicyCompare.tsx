"use client";

import { amount, formatAmount, formatDuration, shortAddress } from "@/domain/amount";
import type { PolicyView } from "@/domain/cosign";
import { useIntegrations } from "@/integrations/providers";
import { cn } from "@/lib/utils";

const MODE = { strict: "Strict", standard: "Standard" } as const;

export function PolicyCompare({ before, after }: { before: PolicyView | null; after: PolicyView }) {
  const { config } = useIntegrations();
  const money = (raw: bigint) => formatAmount(amount(raw, { decimals: config.mintDecimals, symbol: config.mintSymbol }));
  const rows: { label: string; before: string | null; after: string; changed: boolean }[] = [
    { label: "Daily limit", before: before && money(before.dailyLimit), after: money(after.dailyLimit), changed: before?.dailyLimit !== after.dailyLimit },
    { label: "Timelock", before: before && formatDuration(before.delaySeconds), after: formatDuration(after.delaySeconds), changed: before?.delaySeconds !== after.delaySeconds },
    { label: "Mode", before: before && MODE[before.mode], after: MODE[after.mode], changed: before?.mode !== after.mode },
    {
      label: "Safe address",
      before: before && shortAddress(before.safeAddress),
      after: shortAddress(after.safeAddress),
      changed: before?.safeAddress !== after.safeAddress,
    },
  ];

  return (
    <table className="relative block w-full text-left text-sm sm:table sm:table-fixed">
      <caption className="sr-only top-0 left-0">Policy before and after this change</caption>
      <thead className="hidden sm:table-header-group">
        <tr className="h-10 text-muted-foreground">
          <th scope="col" className="font-medium">Setting</th>
          <th scope="col" className="font-medium">Now</th>
          <th scope="col" className="font-medium">After signing</th>
        </tr>
      </thead>
      <tbody className="block sm:table-row-group">
        {rows.map((r) => (
          <tr key={r.label} className="grid min-w-0 gap-2 border-t border-border/60 py-3 sm:table-row sm:h-11 sm:py-0">
            <th scope="row" className="block font-normal text-muted-foreground sm:table-cell">{r.label}</th>
            <td className="block min-w-0 [overflow-wrap:anywhere] sm:table-cell sm:py-2 sm:pr-3">
              <span className="mr-2 text-xs text-muted-foreground sm:hidden">Now</span>
              {r.before ?? "Unknown"}
            </td>
            <td className={cn("relative block min-w-0 [overflow-wrap:anywhere] sm:table-cell sm:py-2", r.changed && "font-medium text-pending-ink")}>
              <span className="mr-2 text-xs font-normal text-muted-foreground sm:hidden">After signing</span>
              {r.after}
              {r.changed ? <span className="sr-only top-0 left-0"> (changed)</span> : null}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
