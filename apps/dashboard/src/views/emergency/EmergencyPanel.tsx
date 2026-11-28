"use client";

import { PageContainer } from "@/components/latch/PageContainer";
import { PageIntro } from "@/components/latch/PageIntro";
import type { VaultModel } from "@/contracts/models";
import { vaultCapabilities } from "@/domain/capabilities";
import { newestActivity } from "@/domain/withdrawal";
import { useActivity } from "@/queries/hooks";
import type { VaultAccess } from "@/views/shared/SubjectVaultView";

import { FreezePanel } from "./FreezePanel";
import { FrozenBanner } from "./FrozenBanner";
import { latestFreeze } from "./latest-freeze";
import { RecoveryPanel } from "./RecoveryPanel";

export function EmergencyPanel({ vault, access }: { vault: VaultModel; access: VaultAccess }) {
  const frozen = vault.status === "frozen";
  const activity = useActivity(frozen ? vault.address : null);
  return (
    <PageContainer>
      <PageIntro title="Emergency controls" meta={<span>Freeze first, investigate after. Recovery only ever goes to the safe address.</span>} />
      {frozen ? <FrozenBanner vault={vault} info={activity.data ? latestFreeze(vault, newestActivity(activity.data)) : null} loading={activity.isPending} /> : null}
      <section className="grid items-start gap-3 xl:grid-cols-2">
        <FreezePanel vault={vault} caps={vaultCapabilities(access.wallet, vault)} gate={access.gate} />
        <RecoveryPanel vault={vault} />
      </section>
    </PageContainer>
  );
}
