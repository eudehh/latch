"use client";

import { StatusDot } from "@/components/latch/StatusDot";
import { useIntegrations } from "@/integrations/providers";

/** Always-visible network. */
export function NetworkBadge() {
  const { config } = useIntegrations();
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-background px-3 py-2 group-data-[collapsible=icon]:hidden">
      <StatusDot tone="pending" label={config.cluster === "devnet" ? "Devnet" : "Localnet"} />
    </div>
  );
}
