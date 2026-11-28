import type { Address, RequestModel, VaultModel } from "@/contracts/models";
import { formatAmount, formatCountdown } from "@/domain/amount";
import { trustedDestinationOwner, withdrawalRequestActions, withdrawalRequestStatus, type ClosedRequestStatus } from "@/domain/withdrawal";
import { useLabel } from "@/state/app-state";
import { Button, StatusPill, Surface, WalletIdentity } from "@/ui";

import styles from "./RequestCard.module.css";

interface RequestCardProps {
  request: RequestModel;
  vault: VaultModel;
  wallet: Address | null;
  now: number;
  closedStatus?: ClosedRequestStatus;
  busy: boolean;
  onAction: (action: "execute" | "cancel") => void;
}

export function RequestCard({ request, vault, wallet, now, closedStatus, busy, onAction }: RequestCardProps) {
  const trustedOwner = trustedDestinationOwner(request.destination, vault);
  const label = useLabel(trustedOwner);
  const status = closedStatus ?? withdrawalRequestStatus(request, vault, now);
  const capabilities = withdrawalRequestActions(wallet, vault, request, now);
  const executeReason = closedStatus ? `This request is already ${closedStatus}.` : !capabilities.execute.allowed ? capabilities.execute.reason : undefined;
  const cancelReason = closedStatus ? `This request is already ${closedStatus}.` : !capabilities.cancel.allowed ? capabilities.cancel.reason : undefined;
  const labels = { pending: "Pending", approved: "Approved", executable: "Executable", stale: "Stale", cancelled: "Cancelled", executed: "Executed" };
  const tone = status === "executable" || status === "approved" ? "protected" : status === "pending" ? "pending" : "neutral";

  return (
    <Surface as="article" className={styles.card} aria-label={`Withdrawal request ${request.nonce}`}>
      <header className={styles.header}>
        <h2 className={styles.amount}>{formatAmount(request.amount)}</h2>
        <StatusPill tone={tone}>{labels[status]}</StatusPill>
      </header>
      <dl className={styles.details}>
        <div><dt>Destination{trustedOwner ? " · trusted wallet" : " · token account"}</dt>
          <dd><WalletIdentity address={trustedOwner ?? request.destination} name={label} size="sm" /></dd></div>
        <div><dt>Created</dt><dd><time dateTime={new Date(request.requestedAt * 1_000).toISOString()}>{new Date(request.requestedAt * 1_000).toLocaleString("en-US")}</time></dd></div>
        <div><dt>Timelock</dt><dd>{closedStatus ? "Request closed" : status === "stale" ? "Invalidated; cannot execute" : now < request.executableAt ? `Unlocks ${formatCountdown(request.executableAt, now)}` : "Unlocked"}</dd></div>
      </dl>
      {vault.policy.mode === "strict" && request.status !== "approved" && request.live && !closedStatus &&
        <p className={styles.note}>Approve on your guardian device. Only the guardian can approve; approval does not shorten the timelock.</p>}
      <div className={styles.actions}>
        <Button variant="primary" size="sm" disabledReason={executeReason ?? (busy ? "Wait for the current transaction to finish." : undefined)} onClick={() => onAction("execute")}>Execute</Button>
        <Button size="sm" disabledReason={cancelReason ?? (busy ? "Wait for the current transaction to finish." : undefined)} onClick={() => onAction("cancel")}>Cancel</Button>
      </div>
      {(executeReason || cancelReason) && <p className={styles.note}>{[executeReason, cancelReason].filter((reason, index, reasons) => reason && reasons.indexOf(reason) === index).join(" ")}</p>}
    </Surface>
  );
}
