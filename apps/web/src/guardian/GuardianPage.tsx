import { keypairSigner } from "@veto/sdk";
import { Snowflake } from "lucide-react";

import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";
import { Button, EmptyState, ErrorState, Icon, Skeleton, Surface } from "@/ui";

import { freezeEvery } from "./guardian-actions";
import { getGuardianKey } from "./guardian-key";
import styles from "./GuardianPage.module.css";
import { GuardianVaultCard } from "./GuardianVaultCard";
import { useVaultsGuardedBy } from "./hooks";
import { KeyCard } from "./KeyCard";
import { useGuardianTransaction } from "./use-guardian-transaction";

export function GuardianPage() {
  const { veto } = useIntegrations();
  const { execute, busy } = useGuardianTransaction();
  const address = getGuardianKey().keypair.publicKey.toBase58();
  const vaults = useVaultsGuardedBy(address);
  const active = (vaults.data ?? []).filter((v) => v.status === "active");

  return (
    <div className={styles.page}>
      <div className={styles.intro}>
        <h1 className={styles.title}>Guardian</h1>
        <p className={styles.lead}>
          The second key. It can freeze a vault, approve or cancel withdrawals, and rescue funds only to the safe address the owner registered. It can
          never send funds anywhere else.
        </p>
      </div>

      <KeyCard />

      <section aria-labelledby="guarded-title" className={styles.vaults}>
        <div className={styles.vaultsHead}>
          <h2 id="guarded-title" className={styles.sectionTitle}>
            Vaults you guard
          </h2>
          {active.length > 1 && (
            <Button
              variant="primary"
              loading={busy}
              icon={<Icon as={Snowflake} size={17} />}
              onClick={() =>
                void execute({
                  title: `Freeze ${active.length} vaults`,
                  run: () => freezeEvery(veto, keypairSigner(getGuardianKey().keypair), active),
                  invalidate: [qk.vaultsByGuardian(address), ...active.map((v) => qk.vault(v.address))],
                })
              }
            >
              Freeze all ({active.length})
            </Button>
          )}
        </div>

        {vaults.isPending ? (
          <Surface>
            <Skeleton height="9rem" radius="var(--radius-md)" />
          </Surface>
        ) : vaults.isError ? (
          <Surface>
            <ErrorState title="Vaults could not be loaded" onRetry={() => void vaults.refetch()}>
              The network did not answer. Your key and its vaults are unchanged.
            </ErrorState>
          </Surface>
        ) : vaults.data.length === 0 ? (
          <Surface>
            <EmptyState title="No vault names this key as guardian" seed={address}>
              Copy the address above and give it to the owner when they create their vault. It will show up here once the vault exists.
            </EmptyState>
          </Surface>
        ) : (
          vaults.data.map((v) => <GuardianVaultCard key={v.address} vault={v} />)
        )}
      </section>
    </div>
  );
}
