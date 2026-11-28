import { newestActivity } from "@/domain/withdrawal";
import { useIntegrations } from "@/integrations/providers";
import { useActivity, useOwnVault } from "@/queries/hooks";
import { EmptyState, ErrorState, Skeleton, Surface } from "@/ui";
import { useNow } from "@/pages/requests/useNow";

import { ActivityRow } from "./ActivityRow";
import styles from "./ActivityPage.module.css";

export function ActivityPage() {
  const vault = useOwnVault();
  const activity = useActivity(vault.data?.address);
  const now = useNow();
  const { config } = useIntegrations();

  if (!config.mint) return <EmptyState title="Token setup needed">Configure the supported token mint before loading vault activity.</EmptyState>;
  if (vault.isError) return <ErrorState title="Couldn't load your vault" onRetry={() => void vault.refetch()}>Check the network connection and try again.</ErrorState>;
  if (vault.isPending) return <Surface className={styles.loading} role="status" aria-label="Loading vault"><Skeleton /><Skeleton /><Skeleton /></Surface>;
  if (!vault.data) return <EmptyState title="No vault activity yet">Create a vault to start recording its on-chain activity.</EmptyState>;

  return (
    <section className={styles.page} aria-label="Vault activity">
      <p className={styles.intro}>Recent confirmed program events, newest first. This feed covers the latest 25 vault transactions available from the network.</p>
      {activity.isError ? <ErrorState title="Couldn't load activity" onRetry={() => void activity.refetch()}>Events are unavailable. Check the connection and try again.</ErrorState>
        : activity.isPending ? <Surface className={styles.loading} role="status" aria-label="Loading activity"><Skeleton /><Skeleton /><Skeleton /></Surface>
          : activity.data.length === 0 ? <EmptyState title="No recorded events">No program events were found in the recent transactions returned by the network.</EmptyState>
            : <Surface as="ol" className={styles.events} padded={false}>
              {newestActivity(activity.data).map((event) => <ActivityRow key={event.id} event={event} now={now} />)}
            </Surface>}
    </section>
  );
}
