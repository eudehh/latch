"use client";

import { WalletIcon } from "lucide-react";
import { useState } from "react";

import { ContourGlyph } from "@/components/latch/ContourGlyph";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { Button } from "@/components/ui/button";
import { useIntegrations } from "@/integrations/providers";
import { ConnectDialog } from "@/shell/ConnectDialog";

/** Disconnected state. Honest about what connecting does and doesn't do. */
export function ConnectGate() {
  const [open, setOpen] = useState(false);
  const { config } = useIntegrations();
  return (
    <DashboardCard className="flex flex-col items-center gap-4 px-6 py-14 text-center">
      <ContourGlyph seed="latch-gate" size={80} rings={4} strokeWidth={1.8} className="text-indigo/60" />
      <h2 className="text-xl font-medium">Connect to see your vault</h2>
      <p className="max-w-lg text-sm text-muted-foreground">
        Latch reads the vault your wallet owns. Connecting doesn&apos;t protect anything: only assets you deposit into a vault move under its rules. To look
        around first, paste any vault or owner address in the search above and view it read-only.
      </p>
      <Button className="h-10 px-4" onClick={() => setOpen(true)}>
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
