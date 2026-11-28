import { amount, formatAmount, formatDuration } from "@/domain/amount";
import { itemWeakenings, WEAKENING_COPY, type InstructionSummary } from "@/domain/cosign";
import { useIntegrations } from "@/integrations/providers";
import { WalletIdentity } from "@/ui";

import { PolicyCompare } from "./PolicyCompare";
import styles from "./SummaryItem.module.css";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.row}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function SummaryItem({ item }: { item: InstructionSummary }) {
  const { config } = useIntegrations();
  const weakens = itemWeakenings(item);

  return (
    <li className={styles.item}>
      <h3 className={styles.title}>{TITLES[item.kind] ?? (item.kind === "other" ? item.name : "")}</h3>
      {weakens.length > 0 && (
        <div role="alert" className={styles.warning}>
          <p className={styles.warningTitle}>This weakens your protection</p>
          <ul>
            {weakens.map((w) => (
              <li key={w}>{WEAKENING_COPY[w]}</li>
            ))}
          </ul>
        </div>
      )}
      {item.kind === "createVault" && (
        <dl className={styles.rows}>
          <Row label="Owner">
            <WalletIdentity address={item.owner} size="sm" />
          </Row>
          <Row label="Guardian (you)">
            <WalletIdentity address={item.guardian} size="sm" />
          </Row>
          <Row label="Token mint">
            <WalletIdentity address={item.mint} size="sm" />
            {config.mint !== item.mint && <span className={styles.note}>Not the mint this app supports.</span>}
          </Row>
          <Row label="Safe address">
            <WalletIdentity address={item.policy.safeAddress} size="sm" />
          </Row>
          <Row label="Daily limit">{formatAmount(amount(item.policy.dailyLimit, { decimals: config.mintDecimals, symbol: config.mintSymbol }))}</Row>
          <Row label="Timelock">{formatDuration(item.policy.delaySeconds)}</Row>
          <Row label="Mode">{item.policy.mode === "strict" ? "Strict: you approve every non-trusted withdrawal" : "Standard"}</Row>
          <Row label="Trusted addresses">
            {item.trusted.length === 0 ? (
              "None"
            ) : (
              <ul className={styles.addresses}>
                {item.trusted.map((t) => (
                  <li key={t}>
                    <WalletIdentity address={t} size="sm" />
                  </li>
                ))}
              </ul>
            )}
          </Row>
        </dl>
      )}
      {(item.kind === "updatePolicy" || item.kind === "tightenPolicy") && <PolicyCompare before={item.before} after={item.after} />}
      {(item.kind === "addTrustedAddress" || item.kind === "removeTrustedAddress") && (
        <dl className={styles.rows}>
          <Row label="Address">
            <WalletIdentity address={item.wallet} size="sm" />
          </Row>
        </dl>
      )}
      {item.kind === "rotateGuardian" && (
        <dl className={styles.rows}>
          <Row label="New guardian">
            <WalletIdentity address={item.newGuardian} size="sm" />
          </Row>
        </dl>
      )}
      {item.kind === "authorizeWatchtower" && (
        <dl className={styles.rows}>
          <Row label="Watchtower key">
            <WalletIdentity address={item.watchtower} size="sm" />
          </Row>
        </dl>
      )}
    </li>
  );
}

const TITLES: Partial<Record<InstructionSummary["kind"], string>> = {
  createVault: "Create a vault with you as guardian",
  updatePolicy: "Change the withdrawal policy",
  tightenPolicy: "Tighten the withdrawal policy",
  addTrustedAddress: "Add a trusted destination",
  removeTrustedAddress: "Remove a trusted destination",
  rotateGuardian: "Replace the guardian",
  authorizeWatchtower: "Authorize a watchtower",
};
