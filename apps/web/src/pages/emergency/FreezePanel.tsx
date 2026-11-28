import { PublicKey } from "@solana/web3.js";
import { Snowflake } from "lucide-react";
import { useState } from "react";

import type { VaultModel } from "@/contracts/models";
import type { VaultCapabilities } from "@/domain/capabilities";
import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";
import { useTransaction } from "@/queries/use-transaction";
import { Button, Dialog, Icon, Surface } from "@/ui";

import styles from "./FreezePanel.module.css";

export function FreezePanel({ vault, caps }: { vault: VaultModel; caps: VaultCapabilities }) {
  const { veto } = useIntegrations();
  const { execute, busy } = useTransaction();
  const [confirming, setConfirming] = useState(false);

  const freeze = async () => {
    const ok = await execute({
      title: "Freeze vault",
      run: (signer) => veto.freeze(new PublicKey(vault.address), signer),
      invalidate: [qk.vault(vault.address), qk.vaultsByOwner(vault.owner), qk.vaultsByGuardian(vault.guardian), qk.requests(vault.address), qk.activity(vault.address)],
    });
    if (ok) setConfirming(false);
  };

  return (
    <Surface>
      <h2 className={styles.title}>Freeze this vault</h2>
      <p className={styles.body}>
        If you suspect your seed phrase is exposed, freeze first and investigate after. Freezing never moves funds: it blocks every withdrawal
        and invalidates pending requests. The owner, the guardian or the watchtower can do it.
      </p>
      <div className={styles.actions}>
        <Button
          variant="danger"
          size="lg"
          icon={<Icon as={Snowflake} />}
          disabledReason={caps.freeze.allowed ? undefined : caps.freeze.reason}
          onClick={() => setConfirming(true)}
        >
          Freeze vault
        </Button>
      </div>
      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Freeze this vault?"
        description="Withdrawals stop immediately. Only your guardian can unfreeze it."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={busy} onClick={() => void freeze()}>
              Freeze now
            </Button>
          </>
        }
      >
        <p className={styles.body}>Pending withdrawal requests will be invalidated and have to be made again after unfreezing.</p>
      </Dialog>
    </Surface>
  );
}
