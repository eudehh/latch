"use client";

import { ShieldUserIcon, VaultIcon } from "lucide-react";

import { DashboardCard } from "@/components/latch/DashboardCard";
import { EmptyState } from "@/components/latch/EmptyState";
import { ErrorState } from "@/components/latch/ErrorState";
import { LoadingCard } from "@/components/latch/LoadingCard";
import { PageContainer } from "@/components/latch/PageContainer";
import { PageIntro } from "@/components/latch/PageIntro";
import { WalletIdentity } from "@/components/latch/WalletIdentity";
import type { Address, VaultModel } from "@/contracts/models";
import { useVaultsGuardedBy } from "@/guardian/hooks";

import { VaultCard } from "./VaultCard";

/** One wallet's vaults: the one it owns, and the ones that name it guardian. */
export function WalletsPanel({ wallet, own, watching }: { wallet: Address; own: VaultModel | null; watching: boolean }) {
  const guarded = useVaultsGuardedBy(wallet);
  const guardedOnly = (guarded.data ?? []).filter((v) => v.address !== own?.address);
  return (
    <PageContainer>
      <PageIntro title="Wallets and vaults" meta={<WalletIdentity address={wallet} name={watching ? "Watched owner" : "Connected wallet"} size="sm" />} />
      <section aria-labelledby="owned-title" className="flex flex-col gap-3">
        <h2 id="owned-title" className="text-lg font-medium">
          {watching ? "Vault it owns" : "Vault you own"}
        </h2>
        {own ? (
          <VaultCard vault={own} wallet={wallet} />
        ) : (
          <DashboardCard>
            <EmptyState icon={VaultIcon} title={watching ? "This wallet has no vault" : "You have no vault"}>
              It is not protected: its assets can move with a single signature. Create a vault from Overview to start.
            </EmptyState>
          </DashboardCard>
        )}
      </section>
      <section aria-labelledby="guarded-title" className="flex flex-col gap-3">
        <h2 id="guarded-title" className="text-lg font-medium">
          Vaults {watching ? "it guards" : "you guard"}
        </h2>
        {guarded.isPending ? (
          <LoadingCard label="Loading guarded vaults" rows={1} />
        ) : guarded.isError ? (
          <DashboardCard>
            <ErrorState title="Couldn't read guarded vaults" onRetry={() => void guarded.refetch()}>
              The network didn&apos;t answer. Nothing was changed.
            </ErrorState>
          </DashboardCard>
        ) : guardedOnly.length === 0 ? (
          <DashboardCard>
            <EmptyState icon={ShieldUserIcon} title="No other vaults name this wallet as guardian">
              When another wallet names this one as its guardian, its vault appears here.
            </EmptyState>
          </DashboardCard>
        ) : (
          guardedOnly.map((v) => <VaultCard key={v.address} vault={v} wallet={wallet} />)
        )}
      </section>
    </PageContainer>
  );
}
