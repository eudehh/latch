import { PublicKey } from "@solana/web3.js";
import { useState } from "react";

import type { VaultModel } from "@/contracts/models";
import { parseAmount } from "@/domain/amount";
import { validateWithdrawal, withdrawalPath } from "@/domain/withdrawal";
import { useIntegrations } from "@/integrations/providers";
import { requestWithdrawalTo, withdrawTrustedTo } from "@/integrations/token-accounts";
import { qk, useConnectedAddress } from "@/queries/hooks";
import { useTransaction } from "@/queries/use-transaction";
import { refOf } from "@/guardian/guardian-actions";
import { useNow } from "@/pages/requests/useNow";
import { Button, Dialog } from "@/ui";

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
      run: (signer) => path.kind === "instant"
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
    <Dialog open={open} onClose={close} title="Withdraw" description="Trusted destinations are instant within your remaining limit. Other withdrawals wait."
      footer={<>
        <Button onClick={close} disabledReason={transaction.busy ? "Wait for the transaction to finish." : undefined}>Cancel</Button>
        <Button variant="primary" loading={transaction.busy} disabledReason={validation.error} onClick={() => void submit()}>
          {path?.kind === "instant" ? "Withdraw now" : "Request withdrawal"}
        </Button>
      </>}
    >
      <WithdrawFields vault={vault} destination={destination} onDestination={setDestination} input={input} onInput={setInput} busy={transaction.busy} now={now} reason={validation.error} />
    </Dialog>
  );
}
