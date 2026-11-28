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
    <table className="w-full text-left text-sm">
      <caption className="sr-only">Policy before and after this change</caption>
      <thead>
        <tr className="h-10 text-muted-foreground">
          <th scope="col" className="font-medium">Setting</th>
          <th scope="col" className="font-medium">Now</th>
          <th scope="col" className="font-medium">After signing</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="h-11 border-t border-border/60">
            <th scope="row" className="font-normal text-muted-foreground">{r.label}</th>
            <td>{r.before ?? "Unknown"}</td>
            <td className={cn(r.changed && "font-medium text-pending-ink")}>
              {r.after}
              {r.changed ? <span className="sr-only"> (changed)</span> : null}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
