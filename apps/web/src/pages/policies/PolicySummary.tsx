import type { ReactNode } from "react";

import type { VaultModel } from "@/contracts/models";
import { formatAmount, formatDuration } from "@/domain/amount";
import { Surface, StatusPill, WalletIdentity } from "@/ui";

import styles from "./PolicySummary.module.css";

const MODE_COPY = {
  standard: "After the timelock, a request executes unless it is cancelled or the vault is frozen.",
  strict: "After the timelock, the guardian must also approve before a request can execute.",
} as const;

export function PolicySummary({ vault }: { vault: VaultModel }) {
  const { policy } = vault;
  return (
    <Surface>
      <header className={styles.header}>
        <h2 className={styles.title}>Current policy</h2>
        <StatusPill tone={vault.status === "frozen" ? "emergency" : "protected"} icon={vault.status === "frozen" ? "frozen" : undefined} size="sm">
          {vault.status === "frozen" ? "Vault frozen" : "Vault active"}
        </StatusPill>
      </header>
      <dl className={styles.grid}>
        <Row label="Security mode" note={MODE_COPY[policy.mode]}>
          {policy.mode === "strict" ? "Strict" : "Standard"}
        </Row>
        <Row label="Timelock" note="How long a non-trusted withdrawal waits before it can execute.">
          {formatDuration(policy.delaySeconds)}
        </Row>
        <Row label="Daily limit" note="Cumulative instant withdrawals to trusted destinations per 24 hours.">
          {formatAmount(policy.dailyLimit)}
        </Row>
        <Row label="Safe address" note="The only place a guardian rescue can send funds.">
          <WalletIdentity address={policy.safeAddress} size="sm" />
        </Row>
        <Row label="Guardian" note="Second key: approves, cancels, freezes, unfreezes and rescues.">
          <WalletIdentity address={vault.guardian} size="sm" />
        </Row>
        <Row label="Watchtower" note="A restricted key that can freeze or cancel, never move funds.">
          {vault.watchtower ? <WalletIdentity address={vault.watchtower} size="sm" /> : "Not authorized"}
        </Row>
        <Row label="Policy version" note="Increases with every change; pending requests from an older version are invalidated.">
          {vault.policyVersion.toString()}
        </Row>
      </dl>
    </Surface>
  );
}

function Row({ label, note, children }: { label: string; note: string; children: ReactNode }) {
  return (
    <div className={styles.row}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{children}</dd>
      <dd className={styles.note}>{note}</dd>
    </div>
  );
}
