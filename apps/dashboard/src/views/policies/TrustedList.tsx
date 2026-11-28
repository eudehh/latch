"use client";

import { PublicKey } from "@solana/web3.js";
import { Trash2, BadgeCheckIcon } from "lucide-react";
import { useState } from "react";

import { CosignDialog } from "@/cosign/CosignDialog";
import type { Address, VaultModel } from "@/contracts/models";
import type { VaultCapabilities } from "@/domain/capabilities";
import { MAX_TRUSTED, checkTrustedCandidate } from "@/domain/trusted";
import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";
import { useTransaction } from "@/queries/use-transaction";
import { pushToast } from "@/state/app-state";
import { ActionButton } from "@/components/latch/ActionButton";
import { CardHeader } from "@/components/latch/CardHeader";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { EmptyState } from "@/components/latch/EmptyState";
import { Field } from "@/components/latch/Field";
import { WalletIdentity } from "@/components/latch/WalletIdentity";

import { toVaultRef } from "./vault-ref";

interface Props {
  vault: VaultModel;
  caps: VaultCapabilities;
  wallet: Address | null;
  gate: string | undefined;
}

export function TrustedList({ vault, caps, wallet, gate }: Props) {
  const { veto } = useIntegrations();
  const { execute, busy } = useTransaction();
  const [candidate, setCandidate] = useState("");
  const [cosigning, setCosigning] = useState(false);

  const invalidate = [qk.vault(vault.address), qk.vaultsByOwner(vault.owner), qk.vaultsByGuardian(vault.guardian)];
  const check = candidate.trim() ? checkTrustedCandidate(candidate, vault) : null;
  const isOwner = wallet === vault.owner;
  const addBlocked = gate ?? (!check
    ? "Enter an address to add."
    : !check.ok
      ? check.error
      : !isOwner
        ? "Start from the owner's wallet. The guardian co-signs on its own device."
        : caps.addTrusted.allowed
          ? undefined
          : caps.addTrusted.reason);

  const remove = (target: Address) =>
    execute({
      title: "Remove trusted destination",
      run: async (signer) => {
        const ix = await veto.ix.removeTrustedAddress(toVaultRef(vault), signer.publicKey, new PublicKey(target));
        return veto.send([ix], [signer]);
      },
      invalidate,
    });

  return (
    <DashboardCard className="relative flex flex-col gap-4">
      <CardHeader className="flex-wrap" title="Trusted destinations" action={<span className="text-muted-foreground">{vault.trusted.length} of {MAX_TRUSTED}</span>} />
      <p className="-mt-2 text-sm text-muted-foreground">
        The owner can send to these instantly, up to the daily limit. Removing one is a tightening: the owner or the guardian signs alone.
        Adding one loosens the vault, so both sign.
      </p>

      {vault.trusted.length === 0 ? (
        <EmptyState icon={BadgeCheckIcon} title="No trusted destinations">
          Every withdrawal waits out the timelock until you trust a destination.
        </EmptyState>
      ) : (
        <ul className="flex flex-col">
          {vault.trusted.map((address) => (
            <li key={address} className="relative flex flex-wrap items-center justify-between gap-3 border-t border-border/60 py-3 first:border-t-0">
              <div className="min-w-0 max-w-full [&>span]:max-w-full"><WalletIdentity kind="trusted" address={address} /></div>
              <ActionButton
                variant="secondary"
                className="min-h-11"
                loading={busy}
                disabledReason={gate ?? (caps.removeTrusted.allowed ? undefined : caps.removeTrusted.reason)}
                onClick={() => void remove(address)}
                aria-label={`Remove ${address} from trusted destinations`}
              >
                <Trash2 aria-hidden />
                Remove
              </ActionButton>
            </li>
          ))}
        </ul>
      )}

      <form
        className="flex flex-col gap-3 border-t border-border/60 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!addBlocked) setCosigning(true);
        }}
      >
        <Field
          label="Add a trusted destination"
          value={candidate}
          onChange={(e) => setCandidate(e.target.value)}
          placeholder="Solana address"
          spellCheck={false}
          autoComplete="off"
          error={check && !check.ok ? check.error : undefined}
          hint={check?.ok ? check.warning : `Up to ${MAX_TRUSTED}. The guardian co-signs this change.`}
        />
        <div>
          <ActionButton type="submit" className="min-h-11 w-full sm:w-auto" variant="secondary" disabledReason={addBlocked}>
            Ask guardian to co-sign
          </ActionButton>
        </div>
      </form>

      {check?.ok && (
        <CosignDialog
          open={cosigning}
          title="Add trusted destination"
          guardian={new PublicKey(vault.guardian)}
          buildInstructions={async (owner) => [
            await veto.ix.addTrustedAddress({ ...toVaultRef(vault), owner }, new PublicKey(vault.guardian), new PublicKey(candidate.trim())),
          ]}
          invalidate={invalidate}
          onConfirmed={() => {
            setCosigning(false);
            setCandidate("");
            pushToast({ title: "Add trusted destination", phase: "confirmed", message: "Both signatures confirmed." });
          }}
          onClose={() => setCosigning(false)}
        />
      )}
    </DashboardCard>
  );
}
