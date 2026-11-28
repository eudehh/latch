import { StatusPill } from "@/components/latch/StatusPill";
import type { RequestModel, VaultModel } from "@/contracts/models";
import { formatAmount, formatCountdown } from "@/domain/amount";
import { withdrawalRequestStatus } from "@/domain/withdrawal";
import { DestinationLabel } from "@/views/requests/DestinationLabel";
import { STATUS_LABEL, STATUS_TONE } from "@/views/requests/request-status";

const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function RequestMobileRow({ request, vault, now }: { request: RequestModel; vault: VaultModel; now: number }) {
  const status = withdrawalRequestStatus(request, vault, now);
  const at = new Date(request.requestedAt * 1_000);
  const unlock = !request.live ? "Invalidated" : now < request.executableAt ? formatCountdown(request.executableAt, now) : "Unlocked";

  return (
    <li className="flex min-w-0 flex-col gap-4 border-t border-border/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex flex-wrap gap-x-1 text-base font-medium">
          <span className="wrap-anywhere">{formatAmount(request.amount, { withSymbol: false })}</span>
          <span className="whitespace-nowrap">{request.amount.symbol}</span>
        </p>
        <StatusPill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</StatusPill>
      </div>
      <dl className="grid min-w-0 grid-cols-2 gap-3 text-sm">
        <div className="col-span-2 min-w-0">
          <dt className="mb-1 text-xs text-muted-foreground">Destination</dt>
          <dd><DestinationLabel request={request} vault={vault} /></dd>
        </div>
        <div>
          <dt className="mb-1 text-xs text-muted-foreground">Requested</dt>
          <dd><time dateTime={at.toISOString()}>{date.format(at)}</time></dd>
        </div>
        <div>
          <dt className="mb-1 text-xs text-muted-foreground">Unlocks</dt>
          <dd>{unlock}</dd>
        </div>
      </dl>
    </li>
  );
}
