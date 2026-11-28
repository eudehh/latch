import Link from "next/link";

import { CardHeader } from "@/components/latch/CardHeader";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { WalletIdentity } from "@/components/latch/WalletIdentity";
import type { VaultModel } from "@/contracts/models";
import { formatAmount } from "@/domain/amount";

export function RecoveryPanel({ vault }: { vault: VaultModel }) {
  return (
    <DashboardCard className="flex flex-col gap-4">
      <CardHeader title="Recovery belongs to the guardian" />
      <p className="text-sm text-muted-foreground">
        Once frozen, the owner key can do nothing more, by design. The guardian, on its own device, decides what happens next.
      </p>
      <ul className="flex flex-col gap-2 text-sm">
        <li>
          <strong className="font-medium">Unfreeze</strong> returns the vault to normal operation. Guardian only.
        </li>
        <li>
          <strong className="font-medium">Rescue</strong> moves the whole balance{vault.balance ? ` (${formatAmount(vault.balance)})` : ""} to the safe address
          below, and nowhere else. Guardian only.
        </li>
      </ul>
      <div className="flex flex-col gap-2 rounded-lg bg-muted p-3">
        <span className="text-xs text-muted-foreground">Rescue destination (safe address)</span>
        <WalletIdentity kind="safe" address={vault.policy.safeAddress} />
        <span className="text-xs text-muted-foreground">Changing it needs both the owner and the guardian to sign.</span>
      </div>
      <p className="text-sm">
        <Link className="inline-flex min-h-11 items-center rounded-md underline underline-offset-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" href="/guardian">
          Open the guardian console
        </Link>{" "}
        on the second device to unfreeze or rescue.
      </p>
    </DashboardCard>
  );
}
