"use client";

import { HourglassIcon } from "lucide-react";
import { PublicKey } from "@solana/web3.js";
import Link from "next/link";
import { useState } from "react";

import { DashboardCard } from "@/components/latch/DashboardCard";
import { EmptyState } from "@/components/latch/EmptyState";
import { useAppHref } from "@/components/latch/use-app-href";
import type { RequestModel, VaultModel } from "@/contracts/models";
import { withdrawalRequestActions, type ClosedRequestStatus } from "@/domain/withdrawal";
import { useIntegrations } from "@/integrations/providers";
import { qk } from "@/queries/hooks";
import { useTransaction } from "@/queries/use-transaction";
import type { VaultAccess } from "@/views/shared/SubjectVaultView";
import { useNow } from "@/views/shared/use-now";

import { RequestCard } from "./RequestCard";

export function RequestsList({ vault, requests, access }: { vault: VaultModel; requests: RequestModel[]; access: VaultAccess }) {
  const { veto } = useIntegrations();
  const transaction = useTransaction();
  const now = useNow();
  const activityHref = useAppHref("/app/activity");
  const [closed, setClosed] = useState<Record<string, { request: RequestModel; status: ClosedRequestStatus }>>({});
  const rows = [...requests.filter((request) => !closed[request.address]), ...Object.values(closed).map((entry) => entry.request)].sort(
    (a, b) => b.requestedAt - a.requestedAt,
  );

  async function act(request: RequestModel, action: "execute" | "cancel") {
    if (transaction.busy || closed[request.address] || access.gate) return;
    const capability = withdrawalRequestActions(access.wallet, vault, request, now)[action];
    if (!capability.allowed) return;
    const confirmed = await transaction.execute({
      title: action === "execute" ? "Execute withdrawal" : "Cancel withdrawal request",
      run: (signer) =>
        action === "execute"
          ? veto.executeWithdrawal(new PublicKey(request.address), signer)
          : veto.cancelWithdrawal(
              { address: new PublicKey(vault.address), owner: new PublicKey(vault.owner), mint: new PublicKey(vault.mint), tokenAccount: new PublicKey(vault.tokenAccount) },
              signer,
              new PublicKey(request.address),
            ),
      invalidate: [qk.vault(vault.address), qk.requests(vault.address), qk.activity(vault.address)],
    });
    if (confirmed) setClosed((previous) => ({ ...previous, [request.address]: { request, status: action === "execute" ? "executed" : "cancelled" } }));
  }

  return (
    <div className="flex flex-col gap-3">
      {rows.length === 0 ? (
        <DashboardCard>
          <EmptyState icon={HourglassIcon} title="No open requests">
            Delayed withdrawals appear here while their timelock runs.
          </EmptyState>
        </DashboardCard>
      ) : (
        rows.map((request) => (
          <RequestCard
            key={request.address}
            request={request}
            vault={vault}
            wallet={access.wallet}
            gate={access.gate}
            now={now}
            closedStatus={closed[request.address]?.status}
            busy={transaction.busy}
            onAction={(action) => void act(request, action)}
          />
        ))
      )}
      <p className="text-xs text-muted-foreground">
        Confirmed actions stay visible during this visit. Closed request accounts are removed on-chain; see{" "}
        <Link className="inline-flex min-h-11 items-center rounded-md underline underline-offset-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" href={activityHref}>
          Activity
        </Link>{" "}
        for recorded cancellations and executions.
      </p>
    </div>
  );
}
