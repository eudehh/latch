import { ArrowUpRight, Plus, Snowflake } from "lucide-react";
import { useState } from "react";

import { PROTECTION_COPY, type ProtectionState } from "@/domain/protection";
import { Toasts } from "@/shell/Toasts";
import { pushToast } from "@/state/app-state";
import {
  Atmosphere,
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Icon,
  Logo,
  SampleBadge,
  Skeleton,
  StatusDot,
  StatusPill,
  Surface,
  WalletIdentity,
} from "@/ui";

import styles from "./SystemPreview.module.css";

const PALETTE = ["pearl", "lavender", "peach", "mist", "frost", "carbon"];
const FUNCTIONAL = ["protected", "pending", "emergency"];
const TYPE = [
  ["display", "Move only when you allow it."],
  ["3xl", "1,000.00 USDC"],
  ["2xl", "Overview"],
  ["xl", "Pending requests"],
  ["lg", "Vault ready, no deposits"],
  ["md", "Assets in this vault move only under its policy."],
  ["sm", "Requires the owner and the guardian together."],
  ["xs", "7xKX…gAsU"],
];
// Synthetic addresses for the preview only.
const SAMPLE = ["7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", "4mAq9sPzLx3vRkBnTw8YhJcE2dFgUiOp5QrStVwXyZaB", "9vC2nM8kLpQr4sTuVwXyZaBcDeFgHiJkLmNoPqRsT3wR"];

/** Internal: every token and component state on one page. Dev builds only. */
export function SystemPreview() {
  const [dialog, setDialog] = useState(false);
  return (
    <div className={styles.page}>
      <Atmosphere />
      <header className={styles.header}>
        <Logo />
        <p className={styles.meta}>Design system · internal preview</p>
      </header>

      <Section title="Palette">
        <div className={styles.swatches}>
          {[...PALETTE, ...FUNCTIONAL].map((t) => (
            <figure key={t} className={styles.swatch}>
              <span style={{ background: `var(--${t})` }} />
              <figcaption>{t}</figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section title="Type">
        <div className={styles.type}>
          {TYPE.map(([k, sample]) => (
            <p key={k} style={{ fontSize: `var(--text-${k})`, fontWeight: k === "display" || k === "3xl" || k === "2xl" ? 300 : undefined, letterSpacing: k === "display" || k === "2xl" ? "var(--tracking-display)" : undefined, lineHeight: 1.15 }}>
              <span className={styles.tokenName}>{k}</span> {sample}
            </p>
          ))}
        </div>
      </Section>

      <Section title="Surfaces">
        <div className={styles.row}>
          <Surface level={1} className={styles.demoSurface}>
            Level 1 · panel
            <Surface level={2}>Level 2 · row inside a panel</Surface>
          </Surface>
          <Surface level={3} className={styles.demoSurface}>
            Level 3 · floating
          </Surface>
        </div>
      </Section>

      <Section title="Buttons">
        <div className={styles.row}>
          <Button variant="primary" trailingIcon={<Icon as={ArrowUpRight} size={16} />}>
            Protect your wallet
          </Button>
          <Button variant="secondary" icon={<Icon as={Plus} size={16} />}>
            Add wallet
          </Button>
          <Button variant="ghost">View all</Button>
          <Button variant="danger" icon={<Icon as={Snowflake} size={16} />}>
            Rescue assets
          </Button>
          <Button variant="primary" loading>
            Freezing
          </Button>
          <Button variant="primary" disabledReason="Only the guardian can unfreeze.">
            Unfreeze
          </Button>
          <Button size="sm">Small</Button>
          <Button size="lg" variant="primary">
            Large
          </Button>
        </div>
      </Section>

      <Section title="Status">
        <div className={styles.row}>
          {(Object.keys(PROTECTION_COPY) as ProtectionState[]).map((s) => (
            <StatusPill key={s} tone={PROTECTION_COPY[s].tone} icon={s === "frozen" ? "frozen" : undefined}>
              {PROTECTION_COPY[s].label}
            </StatusPill>
          ))}
          <StatusPill tone="protected" size="sm">
            Small
          </StatusPill>
          <StatusDot tone="protected" label="Watchtower" />
          <StatusDot tone="pending" label="Localnet" />
          <SampleBadge />
        </div>
      </Section>

      <Section title="Identity">
        <div className={styles.row}>
          <WalletIdentity address={SAMPLE[0]!} name="Phantom" />
          <WalletIdentity address={SAMPLE[1]!} name="Cold storage" />
          <WalletIdentity address={SAMPLE[2]!} />
          <WalletIdentity address={SAMPLE[0]!} size="sm" copyable={false} />
        </div>
      </Section>

      <Section title="Fields">
        <div className={styles.grid2}>
          <Field label="Amount" placeholder="0.00" suffix="USDC" hint="Available: 1,000.00 USDC" inputMode="decimal" />
          <Field label="Amount" defaultValue="5000" suffix="USDC" error="This exceeds today's instant limit. Request a delayed withdrawal instead." />
        </div>
      </Section>

      <Section title="States">
        <div className={styles.grid3}>
          <Surface>
            <div style={{ display: "grid", gap: 12 }}>
              <Skeleton width="40%" height="0.9rem" />
              <Skeleton width="70%" height="2.5rem" radius="12px" />
              <Skeleton width="55%" height="0.9rem" />
            </div>
          </Surface>
          <Surface>
            <EmptyState title="No pending requests" action={<Button size="sm">Request a withdrawal</Button>}>
              Withdrawals to untrusted addresses wait here through their timelock.
            </EmptyState>
          </Surface>
          <Surface>
            <ErrorState title="Couldn't reach the network" onRetry={() => undefined}>
              Your vaults are safe on-chain. Check your connection and try again.
            </ErrorState>
          </Surface>
        </div>
      </Section>

      <Section title="Overlays & feedback">
        <div className={styles.row}>
          <Button onClick={() => setDialog(true)}>Open dialog</Button>
          <Button onClick={() => pushToast({ title: "Freeze vault", phase: "confirming", message: "Waiting for confirmation." })}>Toast: confirming</Button>
          <Button onClick={() => pushToast({ title: "Freeze vault", phase: "confirmed", signature: "5h3Kx…sample" })}>Toast: confirmed</Button>
          <Button onClick={() => pushToast({ title: "Withdraw", phase: "failed", message: "This exceeds today's instant limit." })}>Toast: failed</Button>
        </div>
      </Section>

      <Dialog
        open={dialog}
        onClose={() => setDialog(false)}
        title="Freeze all vaults?"
        description="Nothing will be able to leave these vaults until the guardian unfreezes them. Pending withdrawals are cancelled."
        footer={
          <>
            <Button onClick={() => setDialog(false)}>Cancel</Button>
            <Button variant="primary" icon={<Icon as={Snowflake} size={16} />} onClick={() => setDialog(false)}>
              Freeze vaults
            </Button>
          </>
        }
      />
      <Toasts />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}
