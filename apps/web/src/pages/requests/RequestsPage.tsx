import { useOwnVault, useRequests } from "@/queries/hooks";
import { useIntegrations } from "@/integrations/providers";
import { EmptyState, ErrorState, Skeleton, Surface } from "@/ui";

import { RequestsList } from "./RequestsList";
import styles from "./RequestsPage.module.css";

export function RequestsPage() {
  const vault = useOwnVault();
  const requests = useRequests(vault.data);
  const { config } = useIntegrations();

  if (!config.mint) return <EmptyState title="Token setup needed">Configure the supported token mint before loading withdrawal requests.</EmptyState>;
  if (vault.isError) return <ErrorState title="Couldn't load your vault" onRetry={() => void vault.refetch()}>Check the network connection and try again.</ErrorState>;
  if (vault.isPending) return <Surface className={styles.loading} role="status" aria-label="Loading vault"><Skeleton /><Skeleton /><Skeleton /></Surface>;
  if (!vault.data) return <EmptyState title="No vault yet">Create a vault and deposit tokens before requesting a withdrawal.</EmptyState>;

  return (
    <section className={styles.page} aria-label="Withdrawal requests">
      <p className={styles.intro}>Delayed requests reserve tokens. No tokens move until a request executes. Anyone can execute an eligible request; the owner can cancel here.</p>
      {requests.isError ? <ErrorState title="Couldn't load requests" onRetry={() => void requests.refetch()}>Request state is unavailable. Try again before taking action.</ErrorState>
        : requests.isPending ? <Surface className={styles.loading} role="status" aria-label="Loading requests"><Skeleton /><Skeleton /><Skeleton /></Surface>
          : <RequestsList key={vault.data.address} vault={vault.data} requests={requests.data} />}
    </section>
  );
}
