import { keypairSigner } from "@veto/sdk";
import { Snowflake } from "lucide-react";
import { useState } from "react";

import type { VaultModel } from "@/contracts/models";
import { formatAmount, formatDuration, shortAddress } from "@/domain/amount";
import { PROTECTION_COPY, protectionState } from "@/domain/protection";
import { useIntegrations } from "@/integrations/providers";
import { qk, useRequests } from "@/queries/hooks";
import { Button, EmptyState, ErrorState, Icon, Skeleton, StatusPill, Surface, WalletIdentity } from "@/ui";

import { ConfirmDialog } from "./ConfirmDialog";
import { guardianActions } from "./guardian-actions";
import { getGuardianKey } from "./guardian-key";
import { GuardianRequestRow } from "./GuardianRequestRow";
import styles from "./GuardianVaultCard.module.css";
import { UnfreezeDialog } from "./UnfreezeDialog";
import { useGuardianTransaction } from "./use-guardian-transaction";

type Pending = "unfreeze" | "rescue" | "revoke" | null;

export function GuardianVaultCard({ vault }: { vault: VaultModel }) {
  const { veto } = useIntegrations();
  const { execute, busy } = useGuardianTransaction();
  const requests = useRequests(vault);
  const [pending, setPending] = useState<Pending>(null);
  const signer = keypairSigner(getGuardianKey().keypair);
  const actions = guardianActions(veto, vault);
  const invalidate = [qk.vault(vault.address), qk.vaultsByGuardian(vault.guardian), qk.requests(vault.address), qk.activity(vault.address)];
  const frozen = vault.status === "frozen";
  const state = protectionState(vault, requests.data ?? []);
  const copy = PROTECTION_COPY[state];
  const now = Math.floor(Date.now() / 1000);
  const open = requests.data ?? [];

  const run = (title: string, call: () => Promise<{ signature: string }>) => execute({ title, run: call, invalidate });
  const close = () => setPending(null);

  return (
    <Surface as="article" aria-label={`Vault of ${vault.owner}`} className={styles.card}>
      <header className={styles.header}>
        <div className={styles.owner}>
          <p className={styles.eyebrow}>Owner</p>
          <WalletIdentity address={vault.owner} size="sm" />
        </div>
        <StatusPill tone={copy.tone} icon={frozen ? "frozen" : undefined}>
          {copy.label}
        </StatusPill>
      </header>

      <dl className={styles.facts}>
        <div>
          <dt>Balance</dt>
          <dd>{vault.balance ? formatAmount(vault.balance) : "Unavailable"}</dd>
        </div>
        <div>
          <dt>Mode</dt>
          <dd>{vault.policy.mode === "strict" ? "Strict, needs your approval" : "Standard"}</dd>
        </div>
        <div>
          <dt>Timelock</dt>
          <dd>{formatDuration(vault.policy.delaySeconds)}</dd>
        </div>
        <div>
          <dt>Safe address</dt>
          <dd>{shortAddress(vault.policy.safeAddress)}</dd>
        </div>
        <div>
          <dt>Watchtower</dt>
          <dd>{vault.watchtower ? shortAddress(vault.watchtower) : "None authorized"}</dd>
        </div>
      </dl>

      <section aria-label="Withdrawal requests" className={styles.requests}>
        <h3 className={styles.sectionTitle}>Withdrawal requests</h3>
        {requests.isPending ? (
          <Skeleton height="3.5rem" radius="var(--radius-md)" />
        ) : requests.isError ? (
          <ErrorState title="Requests could not be loaded" onRetry={() => void requests.refetch()}>
            Check the network connection, then try again.
          </ErrorState>
        ) : open.length === 0 ? (
          <EmptyState title="No open requests" seed={vault.address}>
            Withdrawals the owner requests will appear here for you to approve or cancel.
          </EmptyState>
        ) : (
          <ul className={styles.list}>
            {open.map((r) => (
              <GuardianRequestRow
                key={r.address}
                request={r}
                strict={vault.policy.mode === "strict"}
                now={now}
                busy={busy}
                onApprove={() => void run("Approve withdrawal", () => actions.approve(signer, r.address))}
                onCancel={() => void run("Cancel withdrawal", () => actions.cancel(signer, r.address))}
              />
            ))}
          </ul>
        )}
      </section>

      <footer className={styles.actions}>
        {frozen ? (
          <>
            <Button variant="primary" disabled={busy} onClick={() => setPending("unfreeze")}>
              Unfreeze vault
            </Button>
            <Button variant="danger" disabled={busy} onClick={() => setPending("rescue")}>
              Rescue to safe address
            </Button>
          </>
        ) : (
          <Button
            variant="primary"
            loading={busy}
            icon={<Icon as={Snowflake} size={17} />}
            onClick={() => void run("Freeze vault", () => actions.freeze(signer))}
          >
            Freeze vault
          </Button>
        )}
        {vault.watchtower && (
          <Button variant="ghost" disabled={busy} onClick={() => setPending("revoke")}>
            Revoke watchtower
          </Button>
        )}
      </footer>

      <UnfreezeDialog
        open={pending === "unfreeze"}
        hasWatchtower={vault.watchtower !== null}
        busy={busy}
        onClose={close}
        onConfirm={(revoke) => {
          close();
          void run("Unfreeze vault", () => actions.unfreeze(signer, revoke));
        }}
      />
      <ConfirmDialog
        open={pending === "rescue"}
        title="Rescue the whole balance?"
        description={`Everything in this vault moves to the pre-registered safe address ${vault.policy.safeAddress}. This is the emergency exit and cannot be undone.`}
        confirmLabel="Rescue funds"
        tone="danger"
        busy={busy}
        onClose={close}
        onConfirm={() => {
          close();
          void run("Rescue to safe address", () => actions.rescue(signer));
        }}
      />
      <ConfirmDialog
        open={pending === "revoke"}
        title="Revoke the watchtower?"
        description="Auto-freeze stops for this vault. Only a guardian can revoke it, and the owner cannot switch it back on without you."
        confirmLabel="Revoke watchtower"
        busy={busy}
        onClose={close}
        onConfirm={() => {
          close();
          void run("Revoke watchtower", () => actions.revokeWatchtower(signer));
        }}
      />
    </Surface>
  );
}
