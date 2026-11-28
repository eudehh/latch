"use client";

import { SearchXIcon, VaultIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { PageContainer } from "@/components/latch/PageContainer";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { EmptyState } from "@/components/latch/EmptyState";
import { ErrorState } from "@/components/latch/ErrorState";
import { LoadingCard } from "@/components/latch/LoadingCard";
import type { Address, VaultModel } from "@/contracts/models";
import { readOnlyReason } from "@/domain/viewer";
import { useIntegrations } from "@/integrations/providers";
import { useConnectedAddress, useSubjectVault } from "@/queries/hooks";
import { Button } from "@/components/ui/button";

import { ConnectGate } from "./ConnectGate";

export interface VaultAccess {
  wallet: Address | null;
  watching: boolean;
  /** Set in read-only mode when the connected wallet holds no role on this vault. */
  gate: string | undefined;
}

/** Loading, error, disconnected and no-vault states shared by every vault page. */
export function SubjectVaultView({
  children,
  empty,
  disconnectedIntro,
}: {
  children: (vault: VaultModel, access: VaultAccess) => ReactNode;
  empty?: ReactNode;
  disconnectedIntro?: ReactNode;
}) {
  const subject = useSubjectVault();
  const wallet = useConnectedAddress();
  const { config } = useIntegrations();

  if (!config.mint) {
    return (
      <PageContainer>
        <DashboardCard>
          <ErrorState title="Token setup needed">A supported token mint must be configured before Latch can find a vault.</ErrorState>
        </DashboardCard>
      </PageContainer>
    );
  }
  if (subject.idle) {
    return (
      <PageContainer>
        {disconnectedIntro}
        <ConnectGate />
      </PageContainer>
    );
  }
  if (subject.isError) {
    return (
      <PageContainer>
        <DashboardCard>
          <ErrorState title="The vault could not be loaded" onRetry={subject.refetch}>
            Check the network connection and try again. A failed lookup does not mean there is no vault.
          </ErrorState>
        </DashboardCard>
      </PageContainer>
    );
  }
  if (subject.isPending) {
    return (
      <PageContainer>
        <LoadingCard label="Loading vault" />
      </PageContainer>
    );
  }
  if (!subject.vault) {
    if (subject.watching) {
      return (
        <PageContainer>
        <DashboardCard>
          <EmptyState
            icon={SearchXIcon}
            title="No Latch vault at this address"
            action={
              <Button asChild variant="secondary">
                <Link href="/app">Stop watching</Link>
              </Button>
            }
          >
            Neither a vault nor an owner with a vault for the supported token was found at {subject.target?.address}.
          </EmptyState>
        </DashboardCard>
        </PageContainer>
      );
    }
    return (
      <>
        {empty ?? (
          <PageContainer>
          <DashboardCard>
            <EmptyState
              icon={VaultIcon}
              title="No vault for this wallet"
              action={
                <Button asChild>
                  <Link href="/app">Go to Overview</Link>
                </Button>
              }
            >
              Policies, requests and emergency controls belong to a vault. Create one from Overview first.
            </EmptyState>
          </DashboardCard>
          </PageContainer>
        )}
      </>
    );
  }
  const vault = subject.vault;
  return <>{children(vault, { wallet, watching: subject.watching, gate: readOnlyReason(subject.watching, wallet, vault) })}</>;
}
