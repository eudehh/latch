import { HourglassIcon, ListChecksIcon, LockKeyholeIcon, TimerIcon } from "lucide-react";

import { CardHeader } from "@/components/latch/CardHeader";
import { CardLink } from "@/components/latch/CardLink";
import { DashboardCard } from "@/components/latch/DashboardCard";
import type { VaultModel } from "@/contracts/models";
import { amount, formatAmount, formatDuration } from "@/domain/amount";
import { percentOf } from "@/domain/overview";
import { MAX_TRUSTED } from "@/domain/trusted";

import { UsageRow } from "./UsageRow";

export function PolicyUsageCard({ vault, spent }: { vault: VaultModel; spent: bigint | null }) {
  const limit = vault.policy.dailyLimit;
  const plain = (raw: bigint) => formatAmount(amount(raw, limit), { withSymbol: false });
  const balance = vault.balance?.raw ?? 0n;
  return (
    <DashboardCard className="flex flex-col gap-6">
      <CardHeader title="Policy" action={<CardLink href="/app/policies">Manage</CardLink>} />
      <div className="flex flex-col gap-6">
        <UsageRow
          label="Daily limit used"
          icon={TimerIcon}
          value={spent === null ? "…" : `${percentOf(spent, limit.raw)}%`}
          unit={spent === null ? "" : `${plain(spent)} of ${plain(limit.raw)} ${limit.symbol}`}
          percent={spent === null ? 0 : percentOf(spent, limit.raw)}
          withDivider={false}
        />
        <UsageRow
          label="Reserved by open requests"
          icon={HourglassIcon}
          value={`${percentOf(vault.outstanding.raw, balance)}%`}
          unit={`${plain(vault.outstanding.raw)} ${limit.symbol}`}
          percent={percentOf(vault.outstanding.raw, balance)}
          barClassName="bg-pending"
          withDivider
        />
        <UsageRow
          label="Trusted destinations"
          icon={ListChecksIcon}
          value={`${vault.trusted.length}`}
          unit={`of ${MAX_TRUSTED}`}
          percent={percentOf(BigInt(vault.trusted.length), BigInt(MAX_TRUSTED))}
          withDivider
        />
        <UsageRow
          label="Timelock"
          icon={LockKeyholeIcon}
          value={formatDuration(vault.policy.delaySeconds)}
          unit={vault.policy.mode === "strict" ? "· strict, guardian approves" : "· standard"}
          withDivider
        />
      </div>
    </DashboardCard>
  );
}
