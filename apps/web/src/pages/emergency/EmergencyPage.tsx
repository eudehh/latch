import type { VaultModel } from "@/contracts/models";
import { useActivity, useConnectedAddress } from "@/queries/hooks";
import { vaultCapabilities, type VaultCapabilities } from "@/domain/capabilities";
import { OwnVaultView } from "@/pages/policies/OwnVaultView";

import styles from "./EmergencyPage.module.css";
import { FreezePanel } from "./FreezePanel";
import { FrozenBanner } from "./FrozenBanner";
import { RecoveryPanel } from "./RecoveryPanel";
import { latestFreeze } from "./latest-freeze";

export function EmergencyPage() {
  const wallet = useConnectedAddress();
  return (
    <OwnVaultView>
      {(vault) => <EmergencyView vault={vault} caps={vaultCapabilities(wallet, vault)} />}
    </OwnVaultView>
  );
}

function EmergencyView({ vault, caps }: { vault: VaultModel; caps: VaultCapabilities }) {
  const activity = useActivity(vault.status === "frozen" ? vault.address : null);
  const frozen = vault.status === "frozen";
  return (
    <div className={styles.page}>
      {frozen && <FrozenBanner vault={vault} info={activity.data ? latestFreeze(vault, activity.data) : null} loading={activity.isPending} />}
      <FreezePanel vault={vault} caps={caps} />
      <RecoveryPanel vault={vault} />
    </div>
  );
}
