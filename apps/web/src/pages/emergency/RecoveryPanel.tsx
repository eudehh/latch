import { Link } from "react-router";

import type { VaultModel } from "@/contracts/models";
import { formatAmount } from "@/domain/amount";
import { Surface, WalletIdentity } from "@/ui";

import styles from "./RecoveryPanel.module.css";

export function RecoveryPanel({ vault }: { vault: VaultModel }) {
  return (
    <Surface>
      <h2 className={styles.title}>Recovery belongs to your guardian</h2>
      <p className={styles.body}>
        Once frozen, the owner key can do nothing more, by design. The guardian, on its own device, decides what happens next.
      </p>
      <ul className={styles.steps}>
        <li>
          <strong>Unfreeze</strong> returns the vault to normal operation. Guardian only.
        </li>
        <li>
          <strong>Rescue</strong> moves the whole balance
          {vault.balance ? ` (${formatAmount(vault.balance)})` : ""} to the safe address below, and nowhere else. Guardian only.
        </li>
      </ul>
      <div className={styles.safe}>
        <span className={styles.label}>Rescue destination (safe address)</span>
        <WalletIdentity address={vault.policy.safeAddress} />
        <span className={styles.note}>Changing it needs both the owner and the guardian to sign.</span>
      </div>
      <p className={styles.link}>
        <Link to="/guardian">Open the guardian console</Link> on your second device to unfreeze or rescue.
      </p>
    </Surface>
  );
}
