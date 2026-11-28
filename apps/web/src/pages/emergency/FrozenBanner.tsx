import type { VaultModel } from "@/contracts/models";
import { shortAddress } from "@/domain/amount";
import { Skeleton, StatusPill, Surface } from "@/ui";

import styles from "./FrozenBanner.module.css";
import type { FreezeInfo } from "./latest-freeze";

const ROLE_LABEL = { owner: "the owner", guardian: "the guardian", watchtower: "the watchtower" } as const;

export function FrozenBanner({ vault, info, loading }: { vault: VaultModel; info: FreezeInfo | null; loading: boolean }) {
  return (
    <Surface className={styles.banner} role="status">
      <StatusPill tone="emergency" icon="frozen">
        Vault frozen
      </StatusPill>
      <h2 className={styles.title}>Nothing can leave this vault right now.</h2>
      <p className={styles.body}>
        Withdrawals are blocked and pending requests are invalidated. Only the guardian can unfreeze it, or rescue the funds to the safe address.
      </p>
      <p className={styles.meta}>
        {loading ? (
          <Skeleton width="16rem" />
        ) : info ? (
          <>
            Frozen by {info.role ? ROLE_LABEL[info.role] : info.actor ? `an unrecognized key (${shortAddress(info.actor)})` : "an unknown key"}
            {info.blockTime ? ` on ${new Date(info.blockTime * 1000).toLocaleString()}` : ""}.
          </>
        ) : (
          `Who froze ${shortAddress(vault.address)} isn't in its recent activity.`
        )}
      </p>
    </Surface>
  );
}
