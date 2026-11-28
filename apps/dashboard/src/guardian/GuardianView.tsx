"use client";

import { keypairSigner } from "@veto/sdk";
import { SnowflakeIcon, KeyRoundIcon } from "lucide-react";

import { ActionButton } from "@/components/latch/ActionButton";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { EmptyState } from "@/components/latch/EmptyState";
import { ErrorState } from "@/components/latch/ErrorState";
import { LoadingCard } from "@/components/latch/LoadingCard";
import { PageContainer } from "@/components/latch/PageContainer";
import { PageIntro } from "@/components/latch/PageIntro";
import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";

import { freezeEvery } from "./guardian-actions";
import { getGuardianKey } from "./guardian-key";
import { GuardianVaultCard } from "./GuardianVaultCard";
import { useVaultsGuardedBy } from "./hooks";
import { KeyCard } from "./KeyCard";
import { useGuardianTransaction } from "./use-guardian-transaction";

export function GuardianView() {
  const { veto } = useIntegrations();
  const { execute, busy } = useGuardianTransaction();
  const address = getGuardianKey().keypair.publicKey.toBase58();
  const vaults = useVaultsGuardedBy(address);
  const active = (vaults.data ?? []).filter((v) => v.status === "active");

  return (
    <PageContainer>
      <PageIntro
        title="Guardian"
        meta={
          <span>
            The second key. It can freeze a vault, approve or cancel withdrawals, and rescue funds only to the safe address the owner registered. It can never
            send funds anywhere else.
          </span>
        }
        actions={
          active.length > 1 ? (
            <ActionButton
              className="min-h-11 w-full px-4 sm:w-auto"
              loading={busy}
              onClick={() =>
                void execute({
                  title: `Freeze ${active.length} vaults`,
                  run: () => freezeEvery(veto, keypairSigner(getGuardianKey().keypair), active),
                  invalidate: [qk.vaultsByGuardian(address), ...active.map((v) => qk.vault(v.address))],
                })
              }
            >
              <SnowflakeIcon aria-hidden />
              Freeze all ({active.length})
            </ActionButton>
          ) : null
        }
      />
      <section className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,25rem)]">
        <div className="min-w-0 xl:col-start-2 xl:row-start-1"><KeyCard /></div>
        <div aria-labelledby="guarded-title" className="flex min-w-0 flex-col gap-3 xl:col-start-1 xl:row-start-1">
          <h2 id="guarded-title" className="text-lg font-medium">
            Vaults you guard
          </h2>
          {vaults.isPending ? (
            <LoadingCard label="Loading guarded vaults" rows={2} />
          ) : vaults.isError ? (
            <DashboardCard>
              <ErrorState title="Vaults could not be loaded" onRetry={() => void vaults.refetch()}>
                The network did not answer. Your key and its vaults are unchanged.
              </ErrorState>
            </DashboardCard>
          ) : vaults.data.length === 0 ? (
            <DashboardCard>
              <EmptyState icon={KeyRoundIcon} title="No vault names this key as guardian">
                Copy the key on the right and give it to the owner when they create their vault. It will show up here once the vault exists.
              </EmptyState>
            </DashboardCard>
          ) : (
            vaults.data.map((v) => <GuardianVaultCard key={v.address} vault={v} />)
          )}
        </div>
      </section>
    </PageContainer>
  );
}
