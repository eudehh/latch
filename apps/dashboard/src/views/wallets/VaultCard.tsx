"use client";

import Link from "next/link";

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
  const facts: [string, string][] = [
    ["Deposited", vault.balance ? formatAmount(vault.balance) : "Unavailable"],
    ["Mode", vault.policy.mode === "strict" ? "Strict" : "Standard"],
    ["Timelock", formatDuration(vault.policy.delaySeconds)],
    ["Watchtower", vault.watchtower ? "Authorized" : "Not authorized"],
  ];

  return (
    <DashboardCard aria-label={`Vault ${vault.address}`} className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <WalletIdentity address={vault.address} name="Vault" />
        <div className="flex flex-wrap items-center gap-2">
          {roles.map((r) => (
            <StatusPill key={r} tone="neutral" size="sm">
              {ROLE_LABEL[r]}
            </StatusPill>
          ))}
          <StatusPill tone={copy.tone} icon={state === "frozen" ? "frozen" : undefined}>
            {copy.label}
          </StatusPill>
        </div>
      </header>
      <p className="text-sm text-muted-foreground">{copy.detail}</p>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1 rounded-lg bg-muted p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <footer className="flex flex-wrap gap-4 text-sm">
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
