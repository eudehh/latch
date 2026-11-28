import type { ReactNode } from "react";
import { useNavigate } from "react-router";

import type { VaultModel } from "@/contracts/models";
import { useOwnVault } from "@/queries/hooks";
import { Button, EmptyState, ErrorState, Skeleton, Surface } from "@/ui";

import styles from "./OwnVaultView.module.css";

/** Loading, error and no-vault states shared by the pages that act on the connected wallet's own vault. */
export function OwnVaultView({ children }: { children: (vault: VaultModel) => ReactNode }) {
  const navigate = useNavigate();
  const { data: vault, isPending, isError, refetch } = useOwnVault();

  if (isPending) {
    return (
      <Surface className={styles.loading} aria-busy>
        <Skeleton width="40%" height="1.5rem" />
        <Skeleton height="4rem" />
        <Skeleton height="4rem" />
      </Surface>
    );
  }
  if (isError) {
    return (
      <Surface>
        <ErrorState title="Couldn't read your vault" onRetry={() => void refetch()}>
          The network didn't answer. Nothing was changed.
        </ErrorState>
      </Surface>
    );
  }
  if (!vault) {
    return (
      <Surface>
        <EmptyState
          title="No vault for this wallet"
          seed="no-vault"
          action={
            <Button variant="primary" onClick={() => navigate("/app")}>
              Go to Overview
            </Button>
          }
        >
          Policies and emergency controls belong to a vault. Create one from Overview first.
        </EmptyState>
      </Surface>
    );
  }
  return <>{children(vault)}</>;
}
