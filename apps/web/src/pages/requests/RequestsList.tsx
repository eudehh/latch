import { PublicKey } from "@solana/web3.js";
import { useState } from "react";
import { Link } from "react-router";

import type { RequestModel, VaultModel } from "@/contracts/models";
import type { ClosedRequestStatus } from "@/domain/withdrawal";
import { withdrawalRequestActions } from "@/domain/withdrawal";
import { useIntegrations } from "@/integrations/providers";
import { qk, useConnectedAddress } from "@/queries/hooks";
import { useTransaction } from "@/queries/use-transaction";
import { EmptyState } from "@/ui";

import { RequestCard } from "./RequestCard";
import styles from "./RequestsList.module.css";
import { useNow } from "./useNow";

export function RequestsList({ vault, requests }: { vault: VaultModel; requests: RequestModel[] }) {
  const wallet = useConnectedAddress();
  const { veto } = useIntegrations();
  const transaction = useTransaction();
  const now = useNow();
  const [closed, setClosed] = useState<Record<string, { request: RequestModel; status: ClosedRequestStatus }>>({});
  const rows = [...requests.filter((request) => !closed[request.address]), ...Object.values(closed).map((entry) => entry.request)]
    .sort((a, b) => b.requestedAt - a.requestedAt);

  async function act(request: RequestModel, action: "execute" | "cancel") {
    if (transaction.busy || closed[request.address]) return;
    const capability = withdrawalRequestActions(wallet, vault, request, now)[action];
    if (!capability.allowed) return;
    const confirmed = await transaction.execute({
      title: action === "execute" ? "Execute withdrawal" : "Cancel withdrawal request",
      run: (signer) => action === "execute"
        ? veto.executeWithdrawal(new PublicKey(request.address), signer)
        : veto.cancelWithdrawal({ address: new PublicKey(vault.address), owner: new PublicKey(vault.owner), mint: new PublicKey(vault.mint), tokenAccount: new PublicKey(vault.tokenAccount) }, signer, new PublicKey(request.address)),
      invalidate: [qk.vault(vault.address), qk.requests(vault.address), qk.activity(vault.address)],
    });
    if (confirmed) setClosed((previous) => ({ ...previous, [request.address]: { request, status: action === "execute" ? "executed" : "cancelled" } }));
  }

  return (
    <div className={styles.list}>
      {rows.length === 0 ? <EmptyState title="No open requests">Delayed withdrawals appear here while their timelock runs.</EmptyState>
        : rows.map((request) => <RequestCard key={request.address} request={request} vault={vault} wallet={wallet} now={now}
          closedStatus={closed[request.address]?.status} busy={transaction.busy} onAction={(action) => void act(request, action)} />)}
      <p className={styles.note}>Confirmed actions stay visible during this visit. Closed request accounts are removed on-chain; see <Link to="/app/activity">Activity</Link> for recorded cancellations and executions.</p>
    </div>
  );
}
