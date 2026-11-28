"use client";

import { DashboardCard } from "@/components/latch/DashboardCard";
import { EmptyState } from "@/components/latch/EmptyState";
import { Button } from "@/components/ui/button";

export function NoVaultCard({ onCreate }: { onCreate: () => void }) {
  return (
    <DashboardCard>
      <EmptyState title="Your wallet is connected. Create its vault." seed="create-vault" action={<Button className="h-10 px-4" onClick={onCreate}>Create vault · guardian co-signs</Button>}>
        Tokens in your wallet can still move with a single signature. Create a vault with a guardian, then deposit the assets you want its rules to protect.
      </EmptyState>
    </DashboardCard>
  );
}
