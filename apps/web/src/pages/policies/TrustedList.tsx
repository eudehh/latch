import { PublicKey } from "@solana/web3.js";
import { Trash2 } from "lucide-react";
import { useState } from "react";

import { CosignDialog } from "@/cosign/CosignDialog";
import type { Address, VaultModel } from "@/contracts/models";
import type { VaultCapabilities } from "@/domain/capabilities";
import { MAX_TRUSTED, checkTrustedCandidate } from "@/domain/trusted";
import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";
import { useTransaction } from "@/queries/use-transaction";
import { pushToast } from "@/state/app-state";
import { Button, EmptyState, Field, Icon, Surface, WalletIdentity } from "@/ui";

import styles from "./TrustedList.module.css";
import { toVaultRef } from "./vault-ref";

interface Props {
  vault: VaultModel;
  caps: VaultCapabilities;
  wallet: Address | null;
}

export function TrustedList({ vault, caps, wallet }: Props) {
  const { veto } = useIntegrations();
  const { execute, busy } = useTransaction();
  const [candidate, setCandidate] = useState("");
  const [cosigning, setCosigning] = useState(false);

  const invalidate = [qk.vault(vault.address), qk.vaultsByOwner(vault.owner), qk.vaultsByGuardian(vault.guardian)];
  const check = candidate.trim() ? checkTrustedCandidate(candidate, vault) : null;
  const isOwner = wallet === vault.owner;
  const addBlocked = !check
    ? "Enter an address to add."
    : !check.ok
      ? check.error
      : !isOwner
        ? "Start from the owner's wallet. The guardian co-signs on its own device."
        : caps.addTrusted.allowed
          ? undefined
          : caps.addTrusted.reason;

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
    <Surface>
      <h2 className={styles.title}>Trusted destinations</h2>
      <p className={styles.lede}>
        The owner can send to these instantly, up to the daily limit. Removing one is a tightening: the owner or the guardian signs alone.
        Adding one loosens the vault, so both sign.
      </p>

      {vault.trusted.length === 0 ? (
        <EmptyState title="No trusted destinations" seed="trusted-empty">
          Every withdrawal waits out the timelock until you trust a destination.
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {vault.trusted.map((address) => (
            <li key={address} className={styles.item}>
              <WalletIdentity address={address} />
              <Button
                size="sm"
                variant="secondary"
                icon={<Icon as={Trash2} size={15} />}
                loading={busy}
                disabledReason={caps.removeTrusted.allowed ? undefined : caps.removeTrusted.reason}
                onClick={() => void remove(address)}
                aria-label={`Remove ${address} from trusted destinations`}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form
        className={styles.add}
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
        <Button type="submit" variant="secondary" disabledReason={addBlocked}>
          Ask guardian to co-sign
        </Button>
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
    </Surface>
  );
}
