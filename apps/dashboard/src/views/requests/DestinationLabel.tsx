"use client";

import type { RequestModel, VaultModel } from "@/contracts/models";
import { shortAddress } from "@/domain/amount";
import { trustedDestinationOwner } from "@/domain/withdrawal";
import { useLabel } from "@/state/app-state";

/** Requests store the destination token account; a trusted one is shown by its wallet. */
export function DestinationLabel({ request, vault }: { request: RequestModel; vault: VaultModel }) {
  const owner = trustedDestinationOwner(request.destination, vault);
  const label = useLabel(owner);
  return (
    <span className="flex min-w-0 flex-col">
      <span className="truncate text-sm font-medium text-foreground" title={owner ?? request.destination}>
        {label ?? shortAddress(owner ?? request.destination)}
      </span>
      <span className="text-xs text-muted-foreground">{owner ? "Trusted wallet" : "Untrusted token account"}</span>
    </span>
  );
}
