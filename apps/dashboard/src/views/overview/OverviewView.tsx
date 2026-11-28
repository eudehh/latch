"use client";

import { useState } from "react";

import { PageContainer } from "@/components/latch/PageContainer";
import { useConnectedAddress, useSubjectVault } from "@/queries/hooks";
import { CreateVaultDialog } from "@/views/create-vault/CreateVaultDialog";
import { SubjectVaultView } from "@/views/shared/SubjectVaultView";

import { NoVaultCard } from "./NoVaultCard";
import { VaultDashboard } from "./VaultDashboard";

export function OverviewView() {
  const owner = useConnectedAddress();
  const subject = useSubjectVault();
  const [creating, setCreating] = useState(false);
  return (
    <SubjectVaultView
      empty={
        <PageContainer>
          <NoVaultCard onCreate={() => setCreating(true)} />
          {creating && owner ? (
            <CreateVaultDialog
              key={owner}
              owner={owner}
              onClose={() => setCreating(false)}
              onCreated={() => {
                setCreating(false);
                subject.refetch();
              }}
            />
          ) : null}
        </PageContainer>
      }
    >
      {(vault, access) => <VaultDashboard key={vault.address} vault={vault} access={access} />}
    </SubjectVaultView>
  );
}
