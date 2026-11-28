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
  const counterpartyRole = roleOf(vault, event.counterparty);
  return (
    <tr className="grid min-w-0 grid-cols-2 items-center gap-x-4 gap-y-2 border-t border-border/60 px-4 py-4 align-middle first:border-t-0 md:first:border-t motion-safe:transition-colors hover:bg-foreground/5 md:table-row md:h-17.5 md:p-0">
      <td className="order-2 block min-w-0 text-sm font-medium md:table-cell md:px-2 md:py-3 lg:px-4">
        <time dateTime={event.blockTime === null ? undefined : new Date(event.blockTime * 1_000).toISOString()}>{relativeEventTime(event.blockTime, now)}</time>
      </td>
      <td className="order-1 col-span-2 block min-w-0 text-sm text-foreground/90 [overflow-wrap:anywhere] md:table-cell md:px-2 md:py-3 lg:px-4">{activityLine(event)}</td>
      <td className="order-4 block self-start min-w-0 md:table-cell md:px-2 md:py-3 lg:px-4 [&>span]:max-w-full">
        <span className="mb-1 block text-xs text-muted-foreground md:hidden">Actor</span>
        {event.actor ? <WalletIdentity kind={role ?? "wallet"} address={event.actor} name={actorLabel ?? (role ? ROLE[role] : null)} size="sm" copyable={false} /> : <span className="text-sm text-muted-foreground">Not in event</span>}
      </td>
      <td className="order-5 block min-w-0 self-start md:table-cell md:px-2 md:py-3 lg:px-4 [&>span]:max-w-full">
        <span className="mb-1 block text-xs text-muted-foreground md:hidden">Counterparty</span>
        {event.counterparty ? <WalletIdentity kind={counterpartyRole ?? "wallet"} address={event.counterparty} name={counterpartyRole ? ROLE[counterpartyRole] : null} size="sm" copyable={false} /> : <span className="text-sm text-muted-foreground">None</span>}
      </td>
      <td className="order-3 block min-w-0 text-right md:table-cell md:px-2 md:py-3 lg:px-4">
        <a className="relative inline-flex min-h-11 items-center gap-1 rounded-md text-sm underline-offset-3 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" href={explorerUrl(config, "tx", event.signature)} target="_blank" rel="noreferrer">
          Transaction <ExternalLinkIcon aria-hidden className="size-3.5" />
          <span className="sr-only top-0 left-0"> (opens in a new tab)</span>
        </a>
      </td>
    </tr>
  );
}
