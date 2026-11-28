"use client";

import { ActionButton } from "@/components/latch/ActionButton";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { StatusPill } from "@/components/latch/StatusPill";
import type { Address, RequestModel, VaultModel } from "@/contracts/models";
import { formatAmount, formatCountdown } from "@/domain/amount";
import { withdrawalRequestActions, withdrawalRequestStatus, type ClosedRequestStatus } from "@/domain/withdrawal";

import { DestinationLabel } from "./DestinationLabel";
import { STATUS_LABEL, STATUS_TONE } from "./request-status";

interface RequestCardProps {
  request: RequestModel;
  vault: VaultModel;
  wallet: Address | null;
  gate: string | undefined;
  now: number;
  closedStatus?: ClosedRequestStatus;
  busy: boolean;
  onAction: (action: "execute" | "cancel") => void;
}

export function RequestCard({ request, vault, wallet, gate, now, closedStatus, busy, onAction }: RequestCardProps) {
  const status = closedStatus ?? withdrawalRequestStatus(request, vault, now);
  const capabilities = withdrawalRequestActions(wallet, vault, request, now);
  const closed = closedStatus ? `This request is already ${closedStatus}.` : undefined;
  const executeReason = closed ?? gate ?? (!capabilities.execute.allowed ? capabilities.execute.reason : undefined);
  const cancelReason = closed ?? gate ?? (!capabilities.cancel.allowed ? capabilities.cancel.reason : undefined);
  const waiting = busy ? "Wait for the current transaction to finish." : undefined;
  const executeNote = executeReason ?? waiting;
  const cancelNote = cancelReason ?? waiting;
  const sharedNote = executeNote === cancelNote ? executeNote : undefined;
  const created = new Date(request.requestedAt * 1_000);

  return (
    <DashboardCard aria-label={`Withdrawal request ${request.nonce}`} className="flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 text-[1.75rem] leading-none font-medium">
          <span className="[overflow-wrap:anywhere]">{formatAmount(request.amount, { withSymbol: false })}</span>{" "}
          <span className="whitespace-nowrap">{request.amount.symbol}</span>
        </h2>
        <StatusPill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</StatusPill>
      </header>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-4 text-sm">
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-muted-foreground">Destination</dt>
          <dd>
            <DestinationLabel request={request} vault={vault} />
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-muted-foreground">Created</dt>
          <dd>
            <time dateTime={created.toISOString()}>{created.toLocaleString("en-US")}</time>
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-muted-foreground">Timelock</dt>
          <dd>
            {closedStatus
              ? "Request closed"
              : status === "stale"
                ? "Invalidated; cannot execute"
                : now < request.executableAt
                  ? `Unlocks ${formatCountdown(request.executableAt, now)}`
                  : "Unlocked"}
          </dd>
        </div>
      </dl>
      {vault.policy.mode === "strict" && request.status !== "approved" && request.live && !closedStatus ? (
        <p className="text-sm text-muted-foreground">Approve on the guardian device. Only the guardian can approve; approval does not shorten the timelock.</p>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="relative flex min-w-0 flex-col items-start gap-2 sm:max-w-sm">
          <ActionButton className="min-h-11 w-full sm:w-auto" disabledReason={executeNote} onClick={() => onAction("execute")}>
            Execute
          </ActionButton>
          {executeNote && !sharedNote ? <p className="text-xs text-muted-foreground">{executeNote}</p> : null}
        </div>
        <div className="relative flex min-w-0 flex-col items-start gap-2 sm:max-w-sm">
          <ActionButton className="min-h-11 w-full sm:w-auto" variant="secondary" disabledReason={cancelNote} onClick={() => onAction("cancel")}>
            Cancel
          </ActionButton>
          {cancelNote && !sharedNote ? <p className="text-xs text-muted-foreground">{cancelNote}</p> : null}
        </div>
        {sharedNote ? <p className="text-xs text-muted-foreground sm:self-center">{sharedNote}</p> : null}
      </div>
    </DashboardCard>
  );
}
