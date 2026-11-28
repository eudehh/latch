"use client";

import { useState } from "react";

import { PageContainer } from "@/components/latch/PageContainer";
import { useConnectedAddress, useSubjectVault } from "@/queries/hooks";
import { ConnectDialog } from "@/shell/ConnectDialog";
import { CreateVaultDialog } from "@/views/create-vault/CreateVaultDialog";
import { SubjectVaultView } from "@/views/shared/SubjectVaultView";

import { LearnRow } from "./learn/LearnRow";
import { NoVaultCard } from "./NoVaultCard";
import { VaultDashboard } from "./VaultDashboard";

export function OverviewView() {
  const owner = useConnectedAddress();
  const subject = useSubjectVault();
  const [creating, setCreating] = useState(false);
  const [connecting, setConnecting] = useState(false);
  return (
    <SubjectVaultView
      disconnectedIntro={
        <>
          <LearnRow action={{ label: "Connect wallet", onSelect: () => setConnecting(true) }} />
          <ConnectDialog open={connecting} onClose={() => setConnecting(false)} />
        </>
      }
      empty={
        <PageContainer>
          <LearnRow action={{ label: "Create your vault", onSelect: () => setCreating(true) }} />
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
