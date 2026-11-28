"use client";

import { CardHeader } from "@/components/latch/CardHeader";
import { CardLink } from "@/components/latch/CardLink";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { StatusDot } from "@/components/latch/StatusDot";
import type { Address, VaultModel, WatchtowerService } from "@/contracts/models";
import { COVERAGE_COPY, watchtowerCoverage } from "@/domain/protection";

import { WatcherRow } from "./WatcherRow";

export interface WatchersCardProps {
  vault: VaultModel;
  wallet: Address | null;
  service: WatchtowerService;
  knownWatchtower: Address | null;
}

/** Every key with power over this vault, what it can do, and whether it can ever move funds. */
export function WatchersCard({ vault, wallet, service, knownWatchtower }: WatchersCardProps) {
  const coverage = COVERAGE_COPY[watchtowerCoverage(vault, service, knownWatchtower)];
  return (
    <DashboardCard className="flex flex-col gap-4 px-0 pb-0">
      <CardHeader className="px-4" title="Who is watching" action={<CardLink href="/app/policies">Policy</CardLink>} />
      <div className="flex flex-col">
        <WatcherRow kind="owner" role="Owner" address={vault.owner} you={wallet === vault.owner} can="Withdraw, freeze" movesFunds="Within policy" withDivider={false} />
        <WatcherRow
          kind="guardian"
          role="Guardian"
          address={vault.guardian}
          you={wallet === vault.guardian}
          can="Approve, rescue"
          movesFunds="Safe address only"
          withDivider
        />
        <WatcherRow
          kind="watchtower"
          role="Watchtower"
          address={vault.watchtower}
          you={wallet !== null && wallet === vault.watchtower}
          can={vault.watchtower ? "Freeze, cancel" : "Nothing"}
          movesFunds="Never"
          status={vault.watchtower ? <StatusDot className="ml-1" tone={coverage.tone} label={coverage.label} /> : null}
          withDivider
        />
      </div>
    </DashboardCard>
  );
}
