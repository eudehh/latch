import { useState } from "react";

import type { RequestModel } from "@/contracts/models";
import { formatAmount, formatCountdown, shortAddress } from "@/domain/amount";
import { Button, StatusPill } from "@/ui";

import { ConfirmDialog } from "./ConfirmDialog";
import styles from "./GuardianRequestRow.module.css";

export interface GuardianRequestRowProps {
  request: RequestModel;
  strict: boolean;
  now: number;
  busy: boolean;
  onApprove: () => void;
  onCancel: () => void;
}

export function GuardianRequestRow({ request, strict, now, busy, onApprove, onCancel }: GuardianRequestRowProps) {
  const [confirming, setConfirming] = useState(false);
  const approved = request.status === "approved";
  const amount = formatAmount(request.amount);
  const canApprove = request.live && !approved;
  const unlock = formatCountdown(request.executableAt, now);

  return (
    <li className={styles.row}>
      <div className={styles.facts}>
        <p className={styles.amount}>
          {amount} <span className={styles.to}>to {shortAddress(request.destination)}</span>
        </p>
        <p className={styles.meta}>
          {!request.live ? "Stale after a freeze or policy change" : approved ? "Approved" : strict ? "Needs your approval" : "Timelock running"}
          {request.live && ` · unlocks ${unlock}`}
        </p>
      </div>
      <StatusPill size="sm" tone={!request.live ? "neutral" : approved ? "protected" : "pending"}>
        {!request.live ? "Stale" : approved ? "Approved" : "Pending"}
      </StatusPill>
      <div className={styles.actions}>
        {canApprove && (
          <Button size="sm" disabled={busy} onClick={() => setConfirming(true)}>
            Approve
          </Button>
        )}
        <Button size="sm" variant="ghost" disabled={busy} onClick={onCancel} aria-label={`Cancel request for ${amount}`}>
          Cancel
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        title="Approve this withdrawal?"
        description={`${amount} will be able to leave the vault for ${request.destination} once the timelock ends. Approve only if the owner confirmed this request with you.`}
        confirmLabel="Approve withdrawal"
        busy={busy}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          onApprove();
          setConfirming(false);
        }}
      />
    </li>
  );
}
