import { useState } from "react";

import { useIntegrations } from "@/integrations/providers";
import { CreateVaultDialog } from "@/pages/create-vault/CreateVaultDialog";
import { useConnectedAddress, useOwnVault } from "@/queries/hooks";
import { Button, EmptyState, ErrorState, Skeleton, Surface } from "@/ui";

import styles from "./OverviewPage.module.css";
import { VaultOverview } from "./VaultOverview";

export function OverviewPage() {
  const owner = useConnectedAddress();
  const { config } = useIntegrations();
  const vault = useOwnVault();
  const [creating, setCreating] = useState(false);

  if (!owner) return <Surface><EmptyState title="Connect your owner wallet">Connect a wallet to see its vault. Connecting alone does not protect assets.</EmptyState></Surface>;
  if (!config.mint) return <Surface><ErrorState title="Token setup needed">A supported token mint must be configured before Latch can find or create your vault.</ErrorState></Surface>;
  if (vault.isError) return <Surface><ErrorState title="Your vault could not be loaded" onRetry={() => void vault.refetch()}>Check the network connection and try again. A failed lookup does not mean you have no vault.</ErrorState></Surface>;
  if (vault.isPending) return (
    <Surface className={styles.loading} aria-label="Loading vault" aria-busy="true">
      <Skeleton /><Skeleton /><Skeleton />
    </Surface>
  );
  if (vault.data) return <VaultOverview key={owner} vault={vault.data} />;

  return (
    <div className={styles.page}>
      <Surface>
        <EmptyState title="Your wallet is connected. Create its vault." action={<Button variant="primary" onClick={() => setCreating(true)}>Create vault</Button>}>
          Tokens in your wallet can still move with a single signature. Create a vault with a guardian, then deposit the assets you want its rules to protect.
        </EmptyState>
      </Surface>
      {creating && <CreateVaultDialog key={owner} owner={owner} onClose={() => setCreating(false)}
        onCreated={() => { setCreating(false); void vault.refetch(); }} />}
    </div>
  );
}
