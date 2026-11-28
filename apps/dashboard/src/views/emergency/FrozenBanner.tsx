import { DashboardCard } from "@/components/latch/DashboardCard";
import { StatusPill } from "@/components/latch/StatusPill";
import { Skeleton } from "@/components/ui/skeleton";
import type { VaultModel } from "@/contracts/models";
import { shortAddress } from "@/domain/amount";
import { ROLE_TITLE } from "@/domain/overview";

import type { FreezeInfo } from "./latest-freeze";

export function FrozenBanner({ vault, info, loading }: { vault: VaultModel; info: FreezeInfo | null; loading: boolean }) {
  return (
    <DashboardCard role="status" className="flex flex-col gap-3 border-transparent bg-emergency-wash">
      <div>
        <StatusPill tone="emergency" icon="frozen">
          Vault frozen
        </StatusPill>
      </div>
      <h2 className="text-lg font-medium">Nothing can leave this vault right now.</h2>
      <p className="text-sm text-muted-foreground">
        Withdrawals are blocked and pending requests are invalidated. Only the guardian can unfreeze it, or rescue the funds to the safe address.
      </p>
      <div className="text-sm">
        {loading ? (
          <Skeleton className="h-4 w-full max-w-64" />
        ) : info ? (
          <>
            Frozen by {info.role ? ROLE_TITLE[info.role] : info.actor ? `an unrecognized key (${shortAddress(info.actor)})` : "an unknown key"}
            {info.blockTime ? ` on ${new Date(info.blockTime * 1000).toLocaleString("en-US")}` : ""}.
          </>
        ) : (
          `Who froze ${shortAddress(vault.address)} isn't in its recent activity.`
        )}
      </div>
    </DashboardCard>
  );
}
