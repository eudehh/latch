import type { Address } from "@/contracts/models";
import { shortAddress } from "@/domain/amount";
import { cn } from "@/lib/utils";

import { ADDRESS_ICONS, type AddressKind } from "./address-icons";
import { CopyButton } from "./CopyButton";

export interface WalletIdentityProps {
  address: Address;
  /** User label, role or connected-wallet name. Absent -> the short address leads. */
  name?: string | null;
  kind?: AddressKind;
  size?: "sm" | "md";
  copyable?: boolean;
}

export function WalletIdentity({ address, name, kind = "wallet", size = "md", copyable = true }: WalletIdentityProps) {
  const Icon = ADDRESS_ICONS[kind];
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-lg bg-muted text-foreground/70",
          size === "sm" ? "size-7" : "size-9",
        )}
      >
        <Icon aria-hidden className={size === "sm" ? "size-4" : "size-5"} strokeWidth={1.75} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium text-foreground/90" title={address}>
          {name ?? shortAddress(address)}
        </span>
        {name ? <span className="truncate font-mono text-xs text-muted-foreground">{shortAddress(address)}</span> : null}
      </span>
      {copyable ? <CopyButton value={address} label="Copy address" /> : null}
    </span>
  );
}
