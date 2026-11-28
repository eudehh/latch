import { Link } from "react-router";

import type { VaultModel } from "@/contracts/models";
import { formatAmount, formatDuration } from "@/domain/amount";
import { rolesOf } from "@/domain/capabilities";
import { PROTECTION_COPY, protectionState } from "@/domain/protection";
import { StatusPill, Surface, WalletIdentity } from "@/ui";

import styles from "./VaultCard.module.css";

const ROLE_LABEL = { owner: "Owner", guardian: "Guardian", watchtower: "Watchtower" } as const;

export function VaultCard({ vault, wallet }: { vault: VaultModel; wallet: string | null }) {
  const roles = rolesOf(wallet, vault);
  // Pending requests are not loaded here, so "withdrawal pending" is deliberately not claimed.
  const state = protectionState(vault);
  const copy = PROTECTION_COPY[state];
  const isOwner = roles.includes("owner");
  const isGuardian = roles.includes("guardian");

  return (
    <Surface as="article" aria-label={`Vault ${vault.address}`} className={styles.card}>
      <header className={styles.header}>
        <WalletIdentity address={vault.address} />
        <div className={styles.pills}>
          {roles.map((r) => (
            <StatusPill key={r} tone="neutral" size="sm" icon={undefined}>
              {ROLE_LABEL[r]}
            </StatusPill>
          ))}
          <StatusPill tone={copy.tone} icon={state === "frozen" ? "frozen" : undefined}>
            {copy.label}
          </StatusPill>
        </div>
      </header>
      <p className={styles.detail}>{copy.detail}</p>
      <dl className={styles.facts}>
        <div>
          <dt>Deposited</dt>
          <dd>{vault.balance ? formatAmount(vault.balance) : "Unavailable"}</dd>
        </div>
        <div>
          <dt>Mode</dt>
          <dd>{vault.policy.mode === "strict" ? "Strict" : "Standard"}</dd>
        </div>
        <div>
          <dt>Timelock</dt>
          <dd>{formatDuration(vault.policy.delaySeconds)}</dd>
        </div>
        <div>
          <dt>Watchtower</dt>
          <dd>{vault.watchtower ? "Authorized" : "Not authorized"}</dd>
        </div>
      </dl>
      <footer className={styles.links}>
        {isOwner && (
          <>
            <Link to="/app/policies">Policies</Link>
            <Link to="/app/emergency">Emergency</Link>
          </>
        )}
        {isGuardian && <Link to="/guardian">Guardian console</Link>}
      </footer>
    </Surface>
  );
}
