"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { DashboardCard } from "@/components/latch/DashboardCard";
import { StatusPill } from "@/components/latch/StatusPill";
import { useAppHref } from "@/components/latch/use-app-href";
import { WalletIdentity } from "@/components/latch/WalletIdentity";
import type { VaultModel } from "@/contracts/models";
import { formatAmount, formatDuration } from "@/domain/amount";
import { rolesOf } from "@/domain/capabilities";
import { PROTECTION_COPY, protectionState } from "@/domain/protection";

const ROLE_LABEL = { owner: "Owner", guardian: "Guardian", watchtower: "Watchtower" } as const;

export function VaultCard({ vault, wallet }: { vault: VaultModel; wallet: string | null }) {
  const roles = rolesOf(wallet, vault);
  // Pending requests are not loaded here, so "withdrawal pending" is deliberately not claimed.
  const state = protectionState(vault);
  const copy = PROTECTION_COPY[state];
  const policies = useAppHref("/app/policies");
  const emergency = useAppHref("/app/emergency");
  const facts: [string, ReactNode][] = [
    ["Deposited", vault.balance ? (
      <><span>{formatAmount(vault.balance, { withSymbol: false })}</span>{" "}<span className="inline-block whitespace-nowrap">{vault.balance.symbol}</span></>
    ) : "Unavailable"],
    ["Mode", vault.policy.mode === "strict" ? "Strict" : "Standard"],
    ["Timelock", formatDuration(vault.policy.delaySeconds)],
    ["Watchtower", vault.watchtower ? "Authorized" : "Not authorized"],
  ];

  return (
    <DashboardCard aria-label={`Vault ${vault.address}`} className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 [&>span]:max-w-full">
        <WalletIdentity kind="vault" address={vault.address} name="Vault" />
        <div className="flex flex-wrap items-center gap-2">
          {roles.map((r) => (
            <StatusPill key={r} tone="neutral" size="sm">
              {ROLE_LABEL[r]}
            </StatusPill>
          ))}
          <StatusPill size="sm" tone={copy.tone} icon={state === "frozen" ? "frozen" : undefined}>
            {copy.label}
          </StatusPill>
        </div>
      </header>
      <p className="text-sm text-muted-foreground">{copy.detail}</p>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3">
        {facts.map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col gap-1 rounded-lg bg-muted p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      <footer className="flex flex-wrap gap-x-4 gap-y-1 text-sm [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center [&>a]:rounded-md [&>a]:focus-visible:ring-2 [&>a]:focus-visible:ring-ring [&>a]:focus-visible:outline-none">
        <Link className="underline underline-offset-3" href={policies}>
          Policies
        </Link>
        <Link className="underline underline-offset-3" href={emergency}>
          Emergency
        </Link>
        {roles.includes("guardian") ? (
          <Link className="underline underline-offset-3" href="/guardian">
            Guardian console
          </Link>
        ) : null}
      </footer>
    </DashboardCard>
  );
}
