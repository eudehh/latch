import type { ReactNode } from "react";

import { ADDRESS_ICONS, type AddressKind } from "@/components/latch/address-icons";
import { CopyButton } from "@/components/latch/CopyButton";
import { shortAddress } from "@/domain/amount";
import { cn } from "@/lib/utils";

export interface WatcherRowProps {
  kind: AddressKind;
  role: string;
  address: string | null;
  you: boolean;
  can: string;
  movesFunds: string;
  status?: ReactNode;
  withDivider: boolean;
}

function StatValue({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-foreground/80">{value}</dd>
    </div>
  );
}

export function WatcherRow({ kind, role, address, you, can, movesFunds, status, withDivider }: WatcherRowProps) {
  const Icon = ADDRESS_ICONS[kind];
  return (
    <div className={cn("flex flex-col gap-3 px-4 py-3", withDivider && "border-t border-border/60")}>
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-11.75 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground/70">
          <Icon aria-hidden className={cn("size-5.5", !address && "opacity-40")} strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 truncate text-sm font-medium text-foreground/80">
            {role}
            {you ? <span className="rounded-full bg-muted px-1.5 text-xs font-normal text-muted-foreground">you</span> : null}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-sm whitespace-nowrap text-muted-foreground">
            {address ? (
              <>
                <span className="font-mono text-xs" title={address}>
                  {shortAddress(address)}
                </span>
                <CopyButton value={address} label={`Copy ${role.toLowerCase()} address`} />
              </>
            ) : (
              <span>Not authorized</span>
            )}
            {status}
          </div>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 pl-14.75">
        <StatValue value={can} label="Can" />
        <StatValue value={movesFunds} label="Moves funds" />
      </dl>
    </div>
  );
}
