import { Link } from "react-router";

import type { VaultModel } from "@/contracts/models";
import { formatAmount } from "@/domain/amount";
import { COVERAGE_COPY, watchtowerCoverage } from "@/domain/protection";
import { formatVaultDelay } from "@/domain/vault-form";
import { useIntegrations } from "@/integrations/providers";
import { useWatchtowerService } from "@/queries/hooks";
import { useLabel } from "@/state/app-state";
import { StatusPill, Surface, WalletIdentity } from "@/ui";

import styles from "./VaultPolicySummary.module.css";

export function VaultPolicySummary({ vault }: { vault: VaultModel }) {
  const { config } = useIntegrations();
  const service = useWatchtowerService();
  const safeLabel = useLabel(vault.policy.safeAddress);
  const guardianLabel = useLabel(vault.guardian);
  const coverage = COVERAGE_COPY[watchtowerCoverage(vault, service, config.watchtower)];
  const checking = !!vault.watchtower && vault.watchtower === config.watchtower && service.state === "checking";
  return (
    <Surface className={styles.summary}>
      <header className={styles.heading}><h2>Protection policy</h2><Link to="/app/policies">Manage policy</Link></header>
      <dl className={styles.policy}>
        <div><dt>Mode</dt><dd>{vault.policy.mode === "strict" ? "Strict" : "Standard"}<span className={styles.hint}>{vault.policy.mode === "strict" ? "Delayed withdrawals require guardian approval and the timelock." : "After the timelock, anyone can execute unless cancelled or frozen."}</span></dd></div>
        <div><dt>Timelock</dt><dd>{formatVaultDelay(vault.policy.delaySeconds)}</dd></div>
        <div><dt>Daily instant limit</dt><dd>{formatAmount(vault.policy.dailyLimit)}</dd></div>
        <div><dt>Safe address</dt><dd><WalletIdentity address={vault.policy.safeAddress} name={safeLabel} size="sm" /><span className={styles.hint}>Guardian rescue can only send here.</span></dd></div>
        <div><dt>Guardian</dt><dd><WalletIdentity address={vault.guardian} name={guardianLabel} size="sm" /></dd></div>
        <div><dt>Trusted destinations</dt><dd>{vault.trusted.length}<span className={styles.hint}>Only these wallets can receive instant withdrawals.</span></dd></div>
        <div><dt>Watchtower</dt><dd>
          <StatusPill tone={checking ? "neutral" : coverage.tone} size="sm">{checking ? "Checking watchtower" : coverage.label}</StatusPill>
          {vault.watchtower && <WalletIdentity address={vault.watchtower} size="sm" />}
          <span className={styles.hint}>May freeze or cancel; can never move funds.</span>
        </dd></div>
      </dl>
    </Surface>
  );
}
