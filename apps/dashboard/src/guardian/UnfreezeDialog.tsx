"use client";

import { useState } from "react";

import { ConfirmDialog } from "./ConfirmDialog";

export interface UnfreezeDialogProps {
  open: boolean;
  hasWatchtower: boolean;
  busy: boolean;
  onConfirm: (revokeWatchtower: boolean) => void;
  onClose: () => void;
}

export function UnfreezeDialog({ open, hasWatchtower, busy, onConfirm, onClose }: UnfreezeDialogProps) {
  const [revoke, setRevoke] = useState(false);
  return (
    <ConfirmDialog
      open={open}
      title="Unfreeze this vault?"
      description="The owner can withdraw again under the vault's policy. Unfreeze only once the owner's keys are safe."
      confirmLabel="Unfreeze vault"
      busy={busy}
      onClose={onClose}
      onConfirm={() => onConfirm(hasWatchtower && revoke)}
    >
      {hasWatchtower ? (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 accent-foreground" checked={revoke} onChange={(e) => setRevoke(e.target.checked)} />
          Also revoke the watchtower (use this if its key may be compromised)
        </label>
      ) : null}
    </ConfirmDialog>
  );
}
