"use client";

import { ExternalLinkIcon } from "lucide-react";

import { WalletIdentity } from "@/components/latch/WalletIdentity";
import type { ActivityItem, VaultModel } from "@/contracts/models";
import { roleOf } from "@/domain/overview";
import { activityLine, relativeEventTime } from "@/domain/withdrawal";
import { explorerUrl } from "@/integrations/config";
import { useIntegrations } from "@/integrations/providers";
import { useLabel } from "@/state/app-state";

const ROLE = { owner: "Owner", guardian: "Guardian", watchtower: "Watchtower" } as const;

export function ActivityRow({ event, vault, now }: { event: ActivityItem; vault: VaultModel; now: number }) {
  const { config } = useIntegrations();
  const actorLabel = useLabel(event.actor);
  const role = roleOf(vault, event.actor);
  return (
    <tr className="h-17.5 border-t border-border/60 align-middle transition-colors hover:bg-foreground/5">
      <td className="px-4 text-sm font-medium">
        <time dateTime={event.blockTime === null ? undefined : new Date(event.blockTime * 1_000).toISOString()}>{relativeEventTime(event.blockTime, now)}</time>
      </td>
      <td className="px-4 text-sm text-foreground/90">{activityLine(event)}</td>
      <td className="px-4">
        {event.actor ? <WalletIdentity address={event.actor} name={actorLabel ?? (role ? ROLE[role] : null)} size="sm" copyable={false} /> : <span className="text-sm text-muted-foreground">Not in event</span>}
      </td>
      <td className="px-4">
        {event.counterparty ? <WalletIdentity address={event.counterparty} size="sm" copyable={false} /> : <span className="text-sm text-muted-foreground">None</span>}
      </td>
      <td className="px-4 text-right">
        <a className="inline-flex items-center gap-1 text-sm underline-offset-3 hover:underline" href={explorerUrl(config, "tx", event.signature)} target="_blank" rel="noreferrer">
          Transaction <ExternalLinkIcon aria-hidden className="size-3.5" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </td>
    </tr>
  );
}
