"use client";

import { SnowflakeIcon } from "lucide-react";
import { useState } from "react";

import { ActionButton } from "@/components/latch/ActionButton";
import { CardHeader } from "@/components/latch/CardHeader";
import { DashboardCard } from "@/components/latch/DashboardCard";
import type { VaultModel } from "@/contracts/models";
import type { VaultCapabilities } from "@/domain/capabilities";

import { FreezeConfirmDialog } from "./FreezeConfirmDialog";

export function FreezePanel({ vault, caps, gate }: { vault: VaultModel; caps: VaultCapabilities; gate: string | undefined }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <DashboardCard className="flex flex-col gap-4">
      <CardHeader title="Freeze this vault" />
      <p className="text-sm text-muted-foreground">
        If you suspect your seed phrase is exposed, freeze first and investigate after. Freezing never moves funds: it blocks every withdrawal and invalidates
        pending requests. The owner, the guardian or the watchtower can do it.
      </p>
      <div>
        <ActionButton
          variant="destructive"
          className="h-10 px-4"
          disabledReason={gate ?? (caps.freeze.allowed ? undefined : caps.freeze.reason)}
          onClick={() => setConfirming(true)}
        >
          <SnowflakeIcon aria-hidden />
          Freeze vault
        </ActionButton>
      </div>
      {confirming ? <FreezeConfirmDialog open vault={vault} onClose={() => setConfirming(false)} /> : null}
    </DashboardCard>
  );
}
