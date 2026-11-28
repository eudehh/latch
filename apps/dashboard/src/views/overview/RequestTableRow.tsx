import { StatusPill } from "@/components/latch/StatusPill";
import type { RequestModel, VaultModel } from "@/contracts/models";
import { formatAmount, formatCountdown } from "@/domain/amount";
import { withdrawalRequestStatus } from "@/domain/withdrawal";
import { DestinationLabel } from "@/views/requests/DestinationLabel";
import { STATUS_LABEL, STATUS_TONE } from "@/views/requests/request-status";

const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export function RequestTableRow({ request, vault, now }: { request: RequestModel; vault: VaultModel; now: number }) {
  const status = withdrawalRequestStatus(request, vault, now);
  const at = new Date(request.requestedAt * 1_000);
  const unlock = !request.live ? "Invalidated" : now < request.executableAt ? formatCountdown(request.executableAt, now) : "Unlocked";
  return (
    <tr className="h-17.5 border-t border-border/60 transition-colors hover:bg-foreground/5">
      <td className="px-3 lg:px-4 text-sm font-medium text-foreground">
        <time dateTime={at.toISOString()} className="flex flex-col">
          <span>{time.format(at)}</span>
          <span className="text-xs font-normal text-muted-foreground">{day.format(at)}</span>
        </time>
      </td>
      <td className="px-3 lg:px-4 text-sm font-medium text-foreground">
        <span className="inline-flex flex-wrap gap-x-1">
          <span className="wrap-anywhere">{formatAmount(request.amount, { withSymbol: false })}</span>
          <span className="whitespace-nowrap">{request.amount.symbol}</span>
        </span>
      </td>
      <td className="px-3 lg:px-4">
        <DestinationLabel request={request} vault={vault} />
      </td>
      <td className="px-3 lg:px-4 text-sm text-foreground/90">{unlock}</td>
      <td className="px-3 lg:px-4">
        <StatusPill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</StatusPill>
      </td>
    </tr>
  );
}
