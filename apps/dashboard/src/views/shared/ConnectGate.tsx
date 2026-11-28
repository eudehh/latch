"use client";

import { WalletIcon } from "lucide-react";
import { useState } from "react";

import { DashboardCard } from "@/components/latch/DashboardCard";
import { Button } from "@/components/ui/button";
import { useIntegrations } from "@/integrations/providers";
import { LogoMark } from "@/landing/LogoMark";
import { ConnectDialog } from "@/shell/ConnectDialog";

/** Disconnected state. Honest about what connecting does and doesn't do. */
export function ConnectGate() {
  const [open, setOpen] = useState(false);
  const { config } = useIntegrations();
  return (
    <DashboardCard className="flex flex-col items-center gap-5 px-5 py-10 text-center sm:px-6 sm:py-14">
      <LogoMark className="size-12 text-foreground" />
      <h2 className="text-xl font-medium">Connect to see your vault</h2>
      <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
        Latch reads the vault your wallet owns. Connecting doesn&apos;t protect anything: only assets you deposit into a vault move under its rules. To look
        around first, paste any vault or owner address in the search above and view it read-only.
      </p>
      <Button className="h-11 w-full px-4 sm:w-auto" onClick={() => setOpen(true)}>
        <WalletIcon aria-hidden />
        Connect wallet
      </Button>
      {config.issues.length > 0 ? (
        <div role="note" className="rounded-lg bg-muted px-4 py-3 text-left text-sm">
          <p className="font-medium text-pending-ink">Setup needed</p>
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">
            {config.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <ConnectDialog open={open} onClose={() => setOpen(false)} />
    </DashboardCard>
  );
}
