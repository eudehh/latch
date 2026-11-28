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
          <span className="[overflow-wrap:anywhere]">{formatAmount(request.amount, { withSymbol: false })}</span>{" "}<span className="inline-block whitespace-nowrap">{request.amount.symbol}</span>{" "}
          <span className="font-normal text-muted-foreground" title={trustedWallet ?? request.destination}>
            to {shortAddress(trustedWallet ?? request.destination)} · {trustedWallet ? "trusted wallet" : "untrusted account"}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {!request.live ? "Stale after a freeze or policy change" : approved ? "Approved" : strict ? "Needs your approval" : "Timelock running"}
          {request.live ? ` · unlocks ${formatCountdown(request.executableAt, now)}` : null}
        </p>
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <StatusPill size="sm" tone={!request.live ? "neutral" : approved ? "protected" : "pending"}>
          {!request.live ? "Stale" : approved ? "Approved" : "Pending"}
        </StatusPill>
        {canApprove ? (
          <Button className="min-h-11 flex-1 sm:flex-none" size="sm" disabled={busy} onClick={() => setConfirming(true)}>
            Approve
          </Button>
        ) : null}
        <div className="border-l border-border pl-2">
          <Button className="min-h-11 text-emergency-ink" size="sm" variant="ghost" disabled={busy} onClick={onCancel} aria-label={`Cancel request for ${amount}`}>
            Cancel
          </Button>
        </div>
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
