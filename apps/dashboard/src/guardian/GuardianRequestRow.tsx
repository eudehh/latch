"use client";

import { useState } from "react";

import { StatusPill } from "@/components/latch/StatusPill";
import { Button } from "@/components/ui/button";
import type { RequestModel, VaultModel } from "@/contracts/models";
import { formatAmount, formatCountdown, shortAddress } from "@/domain/amount";
import { trustedDestinationOwner } from "@/domain/withdrawal";

import { ConfirmDialog } from "./ConfirmDialog";

export interface GuardianRequestRowProps {
  request: RequestModel;
  vault: VaultModel;
  now: number;
  busy: boolean;
  onApprove: () => void;
  onCancel: () => void;
}

export function GuardianRequestRow({ request, vault, now, busy, onApprove, onCancel }: GuardianRequestRowProps) {
  const [confirming, setConfirming] = useState(false);
  const approved = request.status === "approved";
  const amount = formatAmount(request.amount);
  const canApprove = request.live && !approved;
  const strict = vault.policy.mode === "strict";
  const trustedWallet = trustedDestinationOwner(request.destination, vault);

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 py-3 first:border-t-0">
      <div className="min-w-0">
        <p className="text-sm font-medium">
          {amount}{" "}
          <span className="font-normal text-muted-foreground" title={trustedWallet ?? request.destination}>
            to {shortAddress(trustedWallet ?? request.destination)} · {trustedWallet ? "trusted wallet" : "untrusted account"}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {!request.live ? "Stale after a freeze or policy change" : approved ? "Approved" : strict ? "Needs your approval" : "Timelock running"}
          {request.live ? ` · unlocks ${formatCountdown(request.executableAt, now)}` : null}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <StatusPill size="sm" tone={!request.live ? "neutral" : approved ? "protected" : "pending"}>
          {!request.live ? "Stale" : approved ? "Approved" : "Pending"}
        </StatusPill>
        {canApprove ? (
          <Button size="sm" disabled={busy} onClick={() => setConfirming(true)}>
            Approve
          </Button>
        ) : null}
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
