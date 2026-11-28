import type { VaultModel } from "@/contracts/models";
import { PROTECTION_COPY, protectionState } from "@/domain/protection";
import { latestFreezeActor } from "@/domain/vault-form";
import { useActivity } from "@/queries/hooks";
import { ErrorState, Skeleton, StatusPill, WalletIdentity } from "@/ui";

import styles from "./VaultProtection.module.css";

export function VaultProtection({ vault }: { vault: VaultModel }) {
  const frozen = vault.status === "frozen";
  const activity = useActivity(frozen ? vault.address : null);
  const copy = PROTECTION_COPY[protectionState(vault)];
  const actor = latestFreezeActor(activity.data ?? []);
  return (
    <div className={styles.protection}>
      <StatusPill tone={copy.tone} icon={frozen ? "frozen" : undefined}>{copy.label}</StatusPill>
      <p className={styles.detail}>{copy.detail}</p>
      {frozen && (
        <div className={styles.attribution}>
          {activity.isPending ? <span aria-label="Loading freeze attribution"><Skeleton /></span>
            : activity.isError ? <ErrorState title="Freeze attribution unavailable" onRetry={() => void activity.refetch()}>The vault is frozen, but its recent events could not be read.</ErrorState>
            : actor ? <><span>Frozen by</span><WalletIdentity address={actor} name={actor === vault.owner ? "Owner" : actor === vault.guardian ? "Guardian" : actor === vault.watchtower ? "Watchtower" : null} size="sm" /></>
            : <span>Frozen by an address unavailable in recent events.</span>}
        </div>
      )}
    </div>
  );
}
