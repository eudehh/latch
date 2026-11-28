"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { vaultRef } from "@veto/sdk";
import { useState } from "react";

import { Modal } from "@/components/latch/Modal";
import { CosignDialog } from "@/cosign/CosignDialog";
import type { ValidatedVaultForm } from "@/domain/vault-form";
import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";
import { setLabel } from "@/state/app-state";

import { VaultWizard } from "./VaultWizard";

export interface CreateVaultDialogProps {
  owner: string;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateVaultDialog({ owner, onClose, onCreated }: CreateVaultDialogProps) {
  const { config, veto, reads } = useIntegrations();
  const { signTransaction } = useWallet();
  const [review, setReview] = useState<ValidatedVaultForm | null>(null);
  const mint = config.mint;
  const disabledReason = !mint
    ? "A supported token mint must be configured before creating a vault."
    : !signTransaction
      ? "Connect an owner wallet that can sign transactions."
      : undefined;

  if (review && mint) {
    const guardian = new PublicKey(review.guardian);
    const address = reads.vaultAddressFor(owner, mint);
    return (
      <CosignDialog
        open
        title="Create vault"
        guardian={guardian}
        buildInstructions={async (signer) => {
          if (signer.toBase58() !== owner) throw new Error("Reconnect the owner wallet before creating this vault.");
          const mintKey = new PublicKey(mint);
          const instructions = [
            await veto.ix.createVault({
              owner: signer,
              guardian,
              mint: mintKey,
              safeAddress: new PublicKey(review.safeAddress),
              dailyLimit: review.dailyLimit,
              delaySeconds: review.delaySeconds,
              mode: review.mode,
              trustedAddresses: review.trusted.map((destination) => new PublicKey(destination.address)),
            }),
          ];
          if (review.watchtower) {
            if (!config.watchtower) throw new Error("The watchtower key is no longer configured.");
            instructions.push(await veto.ix.authorizeWatchtower(vaultRef(signer, mintKey), guardian, new PublicKey(config.watchtower)));
          }
          return instructions;
        }}
        invalidate={[qk.vault(address), qk.vaultsByOwner(owner), qk.vaultsByGuardian(review.guardian), qk.activity(address)]}
        onConfirmed={() => {
          review.trusted.forEach((destination) => {
            if (destination.label) setLabel(destination.address, destination.label);
          });
          onCreated();
        }}
        onClose={() => setReview(null)}
      />
    );
  }

  return (
    <Modal open onClose={onClose} wide title="Create your vault" description="Four short steps. Your rules are enforced on-chain, not by this app.">
      <VaultWizard
        owner={owner}
        decimals={config.mintDecimals}
        symbol={config.mintSymbol}
        watchtowerConfigured={config.watchtower !== null}
        disabledReason={disabledReason}
        onCancel={onClose}
        onReady={setReview}
      />
    </Modal>
  );
}
