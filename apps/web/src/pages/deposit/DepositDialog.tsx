import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { useRef, useState } from "react";

import type { VaultModel } from "@/contracts/models";
import { parsePositiveTokenAmount } from "@/domain/vault-form";
import { destinationTokenAccount } from "@/domain/withdrawal";
import { useIntegrations } from "@/integrations/providers";
import { qk, useConnectedAddress } from "@/queries/hooks";
import { useTransaction } from "@/queries/use-transaction";
import { Button, Dialog, Field } from "@/ui";

import styles from "./DepositDialog.module.css";

export interface DepositDialogProps {
  open: boolean;
  vault: VaultModel;
  onClose: () => void;
}

export function DepositDialog({ open, vault, onClose }: DepositDialogProps) {
  const owner = useConnectedAddress();
  const { signTransaction } = useWallet();
  const { config, veto } = useIntegrations();
  const { execute, busy } = useTransaction();
  const submitting = useRef(false);
  const [input, setInput] = useState("");
  const [attempted, setAttempted] = useState(false);
  const raw = parsePositiveTokenAmount(input, config.mintDecimals);
  const source = owner && config.mint ? new PublicKey(destinationTokenAccount(owner, config.mint)) : null;
  const disabledReason = !owner ? "Connect the owner's wallet to deposit."
    : owner !== vault.owner ? "Only this vault's owner can deposit from the owner's token account."
    : !signTransaction ? "The connected owner wallet must support signing transactions."
    : !config.mint || config.mint !== vault.mint ? "The vault must use the configured token mint." : undefined;

  async function submit() {
    setAttempted(true);
    if (raw === null || !source || disabledReason || busy || submitting.current) return;
    submitting.current = true;
    try {
      const confirmed = await execute({
        title: "Deposit into vault",
        run: (signer) => {
          if (signer.publicKey.toBase58() !== vault.owner) throw new Error("Reconnect the owner wallet before depositing.");
          return veto.deposit({
            address: new PublicKey(vault.address), owner: new PublicKey(vault.owner),
            mint: new PublicKey(vault.mint), tokenAccount: new PublicKey(vault.tokenAccount),
          }, signer, source, raw);
        },
        invalidate: [qk.vault(vault.address), qk.vaultsByOwner(vault.owner), qk.vaultsByGuardian(vault.guardian), qk.activity(vault.address)],
      });
      if (confirmed) onClose();
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Dialog open={open} onClose={() => { if (!busy) onClose(); }} title={`Deposit ${config.mintSymbol}`}
      description="Move tokens from your owner wallet into the vault. Only deposited assets are protected by its policy.">
      <form className={styles.form} noValidate onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        <Field label={`Amount (${config.mintSymbol})`} inputMode="decimal" autoComplete="off" autoFocus
          value={input} readOnly={busy} onChange={(event) => setInput(event.target.value)}
          error={attempted && raw === null ? "Enter a positive amount within the token precision and on-chain limit." : undefined}
          hint={`Up to ${config.mintDecimals} decimal places. Network fees are paid in SOL.`} />
        <Field label="Source token account" value={source?.toBase58() ?? "Unavailable"} readOnly
          hint="Your wallet's associated token account for the configured mint. It must already hold the tokens you deposit." />
        {vault.status === "frozen" && <p className={styles.hint}>This vault is frozen. Deposits can still enter; withdrawals remain blocked.</p>}
        {disabledReason && <p className={styles.hint}>{disabledReason}</p>}
        <div className={styles.actions}>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="primary" type="submit" loading={busy} disabledReason={disabledReason}>Deposit into vault</Button>
        </div>
      </form>
    </Dialog>
  );
}
