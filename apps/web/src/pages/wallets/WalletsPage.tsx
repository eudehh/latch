import { useConnectedAddress, useGuardedVaults, useOwnVault } from "@/queries/hooks";
import { Surface, EmptyState, ErrorState, Skeleton } from "@/ui";

import { VaultCard } from "./VaultCard";
import styles from "./WalletsPage.module.css";

export function WalletsPage() {
  const wallet = useConnectedAddress();
  const own = useOwnVault();
  const guarded = useGuardedVaults();

  if (own.isPending || guarded.isPending) {
    return (
      <Surface aria-busy className={styles.loading}>
        <Skeleton height="5rem" />
        <Skeleton height="5rem" />
      </Surface>
    );
  }
  if (own.isError || guarded.isError) {
    return (
      <Surface>
        <ErrorState
          title="Couldn't read your vaults"
          onRetry={() => {
            void own.refetch();
            void guarded.refetch();
          }}
        >
          The network didn't answer. Nothing was changed.
        </ErrorState>
      </Surface>
    );
  }

  const owned = own.data ? [own.data] : [];
  // A wallet that guards its own vault would be listed twice.
  const guardedOnly = (guarded.data ?? []).filter((v) => v.address !== own.data?.address);

  return (
    <div className={styles.page}>
      <section aria-labelledby="owned-title" className={styles.section}>
        <h2 id="owned-title" className={styles.heading}>
          Vaults you own
        </h2>
        {owned.length === 0 ? (
          <Surface>
            <EmptyState title="This wallet has no vault" seed="wallet-no-vault">
              It is not protected: its assets can move with a single signature. Create a vault from Overview to start.
            </EmptyState>
          </Surface>
        ) : (
          owned.map((v) => <VaultCard key={v.address} vault={v} wallet={wallet} />)
        )}
      </section>

      <section aria-labelledby="guarded-title" className={styles.section}>
        <h2 id="guarded-title" className={styles.heading}>
          Vaults you guard
        </h2>
        {guardedOnly.length === 0 ? (
          <Surface>
            <EmptyState title="You guard no other vaults" seed="wallet-no-guarded">
              When another wallet names this one as its guardian, its vault appears here.
            </EmptyState>
          </Surface>
        ) : (
          guardedOnly.map((v) => <VaultCard key={v.address} vault={v} wallet={wallet} />)
        )}
      </section>
    </div>
  );
}
