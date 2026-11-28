"use client";

import { PublicKey } from "@solana/web3.js";
import { useState } from "react";

import { ActionButton } from "@/components/latch/ActionButton";
import { Modal } from "@/components/latch/Modal";
import type { VaultModel } from "@/contracts/models";
import { parseAmount } from "@/domain/amount";
import { validateWithdrawal, withdrawalPath } from "@/domain/withdrawal";
import { refOf } from "@/guardian/guardian-actions";
import { useIntegrations } from "@/integrations/providers";
import { requestWithdrawalTo, withdrawTrustedTo } from "@/integrations/token-accounts";
import { qk, useConnectedAddress } from "@/queries/hooks";
import { useTransaction } from "@/queries/use-transaction";
import { useNow } from "@/views/shared/use-now";

import { WithdrawFields } from "./WithdrawFields";

export interface WithdrawDialogProps {
  open: boolean;
  onClose: () => void;
  vault: VaultModel;
}

export function WithdrawDialog({ open, onClose, vault }: WithdrawDialogProps) {
  const [destination, setDestination] = useState("");
  const [input, setInput] = useState("");
  const wallet = useConnectedAddress();
  const { veto } = useIntegrations();
  const transaction = useTransaction();
  const now = useNow();
  const validation = validateWithdrawal(vault, wallet, destination, input);
  const parsed = parseAmount(input, vault.policy.dailyLimit.decimals);
  const path = parsed !== null && parsed > 0n && destination.trim() ? withdrawalPath(vault, destination.trim(), parsed, now) : null;

  const close = () => {
    if (transaction.busy) return;
    setDestination("");
    setInput("");
    onClose();
  };

  async function submit() {
    if (transaction.busy || validation.raw === undefined || !validation.address || !path) return;
    const raw = validation.raw;
    const target = new PublicKey(validation.address);
    const confirmed = await transaction.execute({
      title: path.kind === "instant" ? "Withdraw tokens" : "Request withdrawal",
      run: (signer) =>
        path.kind === "instant"
          ? withdrawTrustedTo(veto, refOf(vault), signer, target, raw)
          : requestWithdrawalTo(veto, new PublicKey(vault.address), signer, target, raw),
      invalidate: [qk.vault(vault.address), qk.requests(vault.address), qk.activity(vault.address)],
    });
    if (confirmed) {
      setDestination("");
      setInput("");
      onClose();
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Withdraw"
      description="Trusted destinations are instant within your remaining limit. Other withdrawals wait."
      footer={
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-end [&>button]:min-h-11">
          <ActionButton variant="secondary" onClick={close} disabledReason={transaction.busy ? "Wait for the transaction to finish." : undefined}>
            Cancel
          </ActionButton>
          <ActionButton loading={transaction.busy} disabledReason={validation.error} onClick={() => void submit()}>
            {path?.kind === "instant" ? "Withdraw now" : "Request withdrawal"}
          </ActionButton>
        </div>
      }
    >
      <WithdrawFields
        vault={vault}
        destination={destination}
        onDestination={setDestination}
        input={input}
        onInput={setInput}
        busy={transaction.busy}
        now={now}
        reason={validation.error}
      />
    </Modal>
  );
}
