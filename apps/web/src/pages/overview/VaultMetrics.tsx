import { Link } from "react-router";

import type { VaultModel } from "@/contracts/models";
import { amount, formatAmount } from "@/domain/amount";
import { useRequests } from "@/queries/hooks";
import { Button, ErrorState, Skeleton } from "@/ui";

import { useVaultWindow } from "./useVaultWindow";
import styles from "./VaultMetrics.module.css";

export function VaultMetrics({ vault }: { vault: VaultModel }) {
  const requests = useRequests(vault);
  const window = useVaultWindow(vault);
  const pendingCount = requests.data?.filter((request) => request.live).length;
  return (
    <dl className={styles.metrics}>
      <div className={styles.metric}>
        <dt>Vault balance</dt>
        <dd className={styles.balance}>{vault.balance === null ? "Unavailable" : formatAmount(vault.balance)}</dd>
        {vault.balance === null && <dd className={styles.hint}>The network could not read the token balance. No amount is assumed.</dd>}
        <dd className={styles.hint}>Only tokens inside this vault follow its rules.</dd>
      </div>
      <div className={styles.metric}>
        <dt>Instant limit left</dt>
        <dd className={styles.value}>
          {window.isError ? "Unavailable" : window.isPending || window.remaining === null ? <Skeleton /> : formatAmount(amount(window.remaining, vault.policy.dailyLimit))}
        </dd>
        <dd className={styles.hint}>Current 24-hour spending window. Trusted destinations only.</dd>
        {window.isError && <dd><Button size="sm" variant="ghost" onClick={() => void window.refetch()}>Retry limit lookup</Button></dd>}
      </div>
      <div className={styles.metric}>
        <dt>Pending requests</dt>
        <dd className={styles.value}>{requests.isError ? "Unavailable" : requests.isPending || pendingCount === undefined ? <Skeleton /> : pendingCount}</dd>
        <dd className={styles.hint}>Includes approved requests waiting for execution. Invalidated requests are excluded.</dd>
        <dd><Link className={styles.link} to="/app/requests">Review requests</Link></dd>
        {requests.isError && <dd><ErrorState title="Requests could not be loaded" onRetry={() => void requests.refetch()}>Try the network again to read your requests.</ErrorState></dd>}
      </div>
    </dl>
  );
}
