"use client";

import { keypairSigner } from "@veto/sdk";
import { SnowflakeIcon, HourglassIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

import { ActionButton } from "@/components/latch/ActionButton";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { EmptyState } from "@/components/latch/EmptyState";
import { ErrorState } from "@/components/latch/ErrorState";
import { StatusPill } from "@/components/latch/StatusPill";
import { WalletIdentity } from "@/components/latch/WalletIdentity";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { VaultModel } from "@/contracts/models";
import { formatAmount, formatDuration, shortAddress } from "@/domain/amount";
import { PROTECTION_COPY, protectionState } from "@/domain/protection";
import { useIntegrations } from "@/integrations/providers";
import { qk, useRequests } from "@/queries/hooks";
import { useNow } from "@/views/shared/use-now";

import { ConfirmDialog } from "./ConfirmDialog";
import { guardianActions } from "./guardian-actions";
import { getGuardianKey } from "./guardian-key";
import { GuardianRequestRow } from "./GuardianRequestRow";
import { UnfreezeDialog } from "./UnfreezeDialog";
import { useGuardianTransaction } from "./use-guardian-transaction";

type Pending = "unfreeze" | "rescue" | "revoke" | null;

export function GuardianVaultCard({ vault }: { vault: VaultModel }) {
  const { veto } = useIntegrations();
  const { execute, busy } = useGuardianTransaction();
  const requests = useRequests(vault);
  const now = useNow();
  const [pending, setPending] = useState<Pending>(null);
  const signer = keypairSigner(getGuardianKey().keypair);
  const actions = guardianActions(veto, vault);
  const invalidate = [qk.vault(vault.address), qk.vaultsByGuardian(vault.guardian), qk.requests(vault.address), qk.activity(vault.address)];
  const frozen = vault.status === "frozen";
  const copy = PROTECTION_COPY[protectionState(vault, requests.data ?? [])];
  const open = requests.data ?? [];
  const run = (title: string, call: () => Promise<{ signature: string }>) => execute({ title, run: call, invalidate });
  const close = () => setPending(null);
  const facts: [string, ReactNode][] = [
    ["Balance", vault.balance ? (
      <><span>{formatAmount(vault.balance, { withSymbol: false })}</span>{" "}<span className="inline-block whitespace-nowrap">{vault.balance.symbol}</span></>
    ) : "Unavailable"],
    ["Mode", vault.policy.mode === "strict" ? "Strict, needs your approval" : "Standard"],
    ["Timelock", formatDuration(vault.policy.delaySeconds)],
    ["Safe address", shortAddress(vault.policy.safeAddress)],
    ["Watchtower", vault.watchtower ? shortAddress(vault.watchtower) : "None authorized"],
  ];

  return (
    <DashboardCard aria-label={`Vault of ${vault.owner}`} className="relative flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 max-w-full flex-col gap-1">
          <span className="text-xs text-muted-foreground">Owner</span>
          <WalletIdentity kind="owner" address={vault.owner} size="sm" />
        </div>
        <StatusPill tone={copy.tone} icon={frozen ? "frozen" : undefined}>
          {copy.label}
        </StatusPill>
      </header>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3">
        {facts.map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col gap-1 rounded-lg bg-muted p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      <section aria-label="Withdrawal requests" className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">Withdrawal requests</h3>
        {requests.isPending ? (
          <Skeleton className="h-14 w-full" />
        ) : requests.isError ? (
          <ErrorState title="Requests could not be loaded" onRetry={() => void requests.refetch()}>
            Check the network connection, then try again.
          </ErrorState>
        ) : open.length === 0 ? (
          <EmptyState icon={HourglassIcon} title="No open requests">
            Withdrawals the owner requests will appear here for you to approve or cancel.
          </EmptyState>
        ) : (
          <ul>
            {open.map((r) => (
              <GuardianRequestRow
                key={r.address}
                request={r}
                vault={vault}
                now={now}
                busy={busy}
                onApprove={() => void run("Approve withdrawal", () => actions.approve(signer, r.address))}
                onCancel={() => void run("Cancel withdrawal", () => actions.cancel(signer, r.address))}
              />
            ))}
          </ul>
        )}
      </section>
      <footer className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:flex-wrap [&>button]:min-h-11">
        {frozen ? (
          <>
            <Button disabled={busy} onClick={() => setPending("unfreeze")}>
              Unfreeze vault
            </Button>
            <div className="border-t border-border/60 pt-3 sm:ml-auto sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
              <Button className="min-h-11 w-full sm:w-auto" variant="destructive" disabled={busy} onClick={() => setPending("rescue")}>
                Rescue to safe address
              </Button>
            </div>
          </>
        ) : (
          <ActionButton loading={busy} onClick={() => void run("Freeze vault", () => actions.freeze(signer))}>
            <SnowflakeIcon aria-hidden />
            Freeze vault
          </ActionButton>
        )}
        {vault.watchtower ? (
          <Button className="border border-border" variant="ghost" disabled={busy} onClick={() => setPending("revoke")}>
            Revoke watchtower
          </Button>
        ) : null}
      </footer>
      <UnfreezeDialog
        open={pending === "unfreeze"}
        hasWatchtower={vault.watchtower !== null}
        busy={busy}
        onClose={close}
        onConfirm={(revoke) => {
          close();
          void run("Unfreeze vault", () => actions.unfreeze(signer, revoke));
        }}
      />
      <ConfirmDialog
        open={pending === "rescue"}
        title="Rescue the whole balance?"
        description={`Everything in this vault moves to the pre-registered safe address ${vault.policy.safeAddress}. This is the emergency exit and cannot be undone.`}
        confirmLabel="Rescue funds"
        tone="danger"
        busy={busy}
        onClose={close}
        onConfirm={() => {
          close();
          void run("Rescue to safe address", () => actions.rescue(signer));
        }}
      />
      <ConfirmDialog
        open={pending === "revoke"}
        title="Revoke the watchtower?"
        description="Auto-freeze stops for this vault. Only a guardian can revoke it, and the owner cannot switch it back on without you."
        confirmLabel="Revoke watchtower"
        busy={busy}
        onClose={close}
        onConfirm={() => {
          close();
          void run("Revoke watchtower", () => actions.revokeWatchtower(signer));
        }}
      />
    </DashboardCard>
  );
}
