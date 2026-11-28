import type { ReactNode } from "react";

import { CardHeader } from "@/components/latch/CardHeader";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { StatusPill } from "@/components/latch/StatusPill";
import { WalletIdentity } from "@/components/latch/WalletIdentity";
import type { VaultModel } from "@/contracts/models";
import { formatAmount, formatDuration } from "@/domain/amount";

const MODE_COPY = {
  standard: "After the timelock, a request executes unless it is cancelled or the vault is frozen.",
  strict: "After the timelock, the guardian must also approve before a request can execute.",
} as const;

function Row({ label, note, children }: { label: string; note: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-border/60 px-4 py-3 first:border-t-0 sm:grid-cols-[10rem_1fr]">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 flex-col gap-1">
        <span className="text-sm font-medium [overflow-wrap:anywhere] [&>span]:max-w-full">{children}</span>
        <span className="text-xs text-muted-foreground">{note}</span>
      </dd>
    </div>
  );
}

export function PolicySummary({ vault }: { vault: VaultModel }) {
  const { policy } = vault;
  return (
    <DashboardCard className="flex flex-col gap-2 px-0 pb-1">
      <CardHeader
        className="flex-wrap px-4"
        title="Current policy"
        action={
          <StatusPill tone={vault.status === "frozen" ? "emergency" : "protected"} icon={vault.status === "frozen" ? "frozen" : undefined} size="sm">
            {vault.status === "frozen" ? "Vault frozen" : "Vault active"}
          </StatusPill>
        }
      />
      <dl>
        <Row label="Security mode" note={MODE_COPY[policy.mode]}>
          {policy.mode === "strict" ? "Strict" : "Standard"}
        </Row>
        <Row label="Timelock" note="How long a non-trusted withdrawal waits before it can execute.">
          {formatDuration(policy.delaySeconds)}
        </Row>
        <Row label="Daily limit" note="Cumulative instant withdrawals to trusted destinations per 24 hours.">
          {formatAmount(policy.dailyLimit)}
        </Row>
        <Row label="Safe address" note="The only place a guardian rescue can send funds.">
          <WalletIdentity kind="safe" address={policy.safeAddress} size="sm" />
        </Row>
        <Row label="Guardian" note="Second key: approves, cancels, freezes, unfreezes and rescues.">
          <WalletIdentity kind="guardian" address={vault.guardian} size="sm" />
        </Row>
        <Row label="Watchtower" note="A restricted key that can freeze or cancel, never move funds.">
          {vault.watchtower ? <WalletIdentity kind="watchtower" address={vault.watchtower} size="sm" /> : "Not authorized"}
        </Row>
        <Row label="Policy version" note="Increases with every change; pending requests from an older version are invalidated.">
          {vault.policyVersion.toString()}
        </Row>
      </dl>
    </DashboardCard>
  );
}
