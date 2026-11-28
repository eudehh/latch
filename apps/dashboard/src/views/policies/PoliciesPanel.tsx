"use client";

import { PageContainer } from "@/components/latch/PageContainer";
import { PageIntro } from "@/components/latch/PageIntro";
import type { VaultModel } from "@/contracts/models";
import { vaultCapabilities } from "@/domain/capabilities";
import type { VaultAccess } from "@/views/shared/SubjectVaultView";

import { PolicyForm } from "./PolicyForm";
import { PolicySummary } from "./PolicySummary";
import { TrustedList } from "./TrustedList";

export function PoliciesPanel({ vault, access }: { vault: VaultModel; access: VaultAccess }) {
  const caps = vaultCapabilities(access.wallet, vault);
  return (
    <PageContainer>
      <PageIntro
        title="The rules this vault enforces"
        meta={<span>Every rule here is enforced by the Latch program on-chain. This app only reads and proposes changes.</span>}
      />
      <section className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,28rem)]">
        <PolicySummary vault={vault} />
        <div className="grid min-w-0 gap-3">
          {/* Keyed by version so the form resets to the new on-chain policy after a change. */}
          <PolicyForm key={String(vault.policyVersion)} vault={vault} caps={caps} wallet={access.wallet} gate={access.gate} />
          <TrustedList vault={vault} caps={caps} wallet={access.wallet} gate={access.gate} />
        </div>
      </section>
    </PageContainer>
  );
}
