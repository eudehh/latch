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
  const created = new Date(request.requestedAt * 1_000);
  const reasons = [executeReason, cancelReason].filter((reason, index, all): reason is string => !!reason && all.indexOf(reason) === index);

  return (
    <DashboardCard aria-label={`Withdrawal request ${request.nonce}`} className="flex flex-col gap-4">
      <header className="flex items-start justify-between gap-3">
        <h2 className="text-[1.75rem] leading-none font-medium">{formatAmount(request.amount)}</h2>
        <StatusPill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</StatusPill>
      </header>
      <dl className="grid gap-4 text-sm sm:grid-cols-3">
        <div className="flex flex-col gap-1">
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
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton disabledReason={executeReason ?? waiting} onClick={() => onAction("execute")}>
          Execute
        </ActionButton>
        <ActionButton variant="secondary" disabledReason={cancelReason ?? waiting} onClick={() => onAction("cancel")}>
          Cancel
        </ActionButton>
        {reasons.length > 0 ? <p className="text-xs text-muted-foreground">{reasons.join(" ")}</p> : null}
      </div>
    </DashboardCard>
  );
}
