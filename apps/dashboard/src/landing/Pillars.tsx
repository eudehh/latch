import { GuardianFigure } from "./GuardianFigure";
import { LandingSection } from "./LandingSection";
import { SectionHeading } from "./SectionHeading";
import { VaultFigure } from "./VaultFigure";
import { WalletsFigure } from "./WalletsFigure";
import styles from "./Pillars.module.css";

const PILLARS = [
  { eyebrow: "Rules on-chain", title: "Limits your key can't skip", Figure: VaultFigure, body: "Trusted destinations, a daily spending limit and a timelock live in the Solana program, not in an app you can bypass." },
  { eyebrow: "A second key", title: "A guardian on another device", Figure: GuardianFigure, body: "Approve, cancel, freeze and rescue from a device that never holds your seed phrase." },
  { eyebrow: "Wallet-agnostic", title: "Keep the wallet you use", Figure: WalletsFigure, body: "Phantom, Solflare, Backpack or Seed Vault. Latch protects what you deposit, without replacing your wallet." },
];

export function Pillars() {
  return (
    <LandingSection id="why" titleId="why-title">
      <SectionHeading
        id="why-title"
        title="Your wallet signs anything. Your vault doesn't."
        lede="A stolen seed phrase usually means an empty wallet within seconds. Latch puts your funds behind rules that a signature alone cannot override."
      />
      <ul className={styles.grid}>
        {PILLARS.map(({ eyebrow, title, body, Figure }) => (
          <li key={eyebrow} className={styles.card}>
            <span className={styles.eyebrow}>{eyebrow}</span>
            <Figure />
            <div>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </LandingSection>
  );
}
