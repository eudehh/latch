import { useState } from "react";

import type { VaultModel } from "@/contracts/models";
import { vaultCapabilities } from "@/domain/capabilities";
import { DepositDialog } from "@/pages/deposit/DepositDialog";
import { WithdrawDialog } from "@/pages/withdraw/WithdrawDialog";
import { useConnectedAddress } from "@/queries/hooks";
import { Button, Surface, WalletIdentity } from "@/ui";

import { VaultMetrics } from "./VaultMetrics";
import { VaultPolicySummary } from "./VaultPolicySummary";
import { VaultProtection } from "./VaultProtection";
import styles from "./VaultOverview.module.css";

export function VaultOverview({ vault }: { vault: VaultModel }) {
  const owner = useConnectedAddress();
  const capabilities = vaultCapabilities(owner, vault);
  const [depositing, setDepositing] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const withdrawalReason = !capabilities.withdrawTrusted.allowed
    ? capabilities.withdrawTrusted.reason : undefined;
  return (
    <div className={styles.page}>
      <Surface className={styles.protection}>
        <div className={styles.heading}>
          <VaultProtection vault={vault} />
          <WalletIdentity address={vault.address} name="Vault" size="sm" />
        </div>
        <VaultMetrics vault={vault} />
        <div className={styles.actions}>
          <Button variant="primary" onClick={() => setDepositing(true)} disabledReason={owner !== vault.owner ? "Connect this vault's owner to deposit from its token account." : undefined}>Deposit</Button>
          <Button onClick={() => setWithdrawing(true)} disabledReason={withdrawalReason}>Withdraw</Button>
        </div>
        {withdrawalReason && <p className={styles.hint}>{withdrawalReason}</p>}
      </Surface>
      <VaultPolicySummary vault={vault} />
      {depositing && <DepositDialog key={owner} open vault={vault} onClose={() => setDepositing(false)} />}
      {withdrawing && <WithdrawDialog key={owner} open vault={vault} onClose={() => setWithdrawing(false)} />}
    </div>
  );
}
