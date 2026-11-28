"use client";

import { PublicKey } from "@solana/web3.js";

import { ActionButton } from "@/components/latch/ActionButton";
import { Modal } from "@/components/latch/Modal";
import { Button } from "@/components/ui/button";
import type { VaultModel } from "@/contracts/models";
import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";
import { useTransaction } from "@/queries/use-transaction";

export function FreezeConfirmDialog({ vault, open, onClose }: { vault: VaultModel; open: boolean; onClose: () => void }) {
  const { veto } = useIntegrations();
  const { execute, busy } = useTransaction();

  const freeze = async () => {
    const ok = await execute({
      title: "Freeze vault",
      run: (signer) => veto.freeze(new PublicKey(vault.address), signer),
      invalidate: [qk.vault(vault.address), qk.vaultsByOwner(vault.owner), qk.vaultsByGuardian(vault.guardian), qk.requests(vault.address), qk.activity(vault.address)],
    });
    if (ok) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Freeze this vault?"
      description="Withdrawals stop immediately. Only your guardian can unfreeze it."
      footer={
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <ActionButton variant="destructive" loading={busy} onClick={() => void freeze()}>
            Freeze now
          </ActionButton>
        </div>
      }
    >
      <p className="text-sm text-muted-foreground">Pending withdrawal requests will be invalidated and have to be made again after unfreezing.</p>
    </Modal>
  );
}
