import { LogoMark } from "@/ui";

import { LandingSection } from "./LandingSection";
import styles from "./Comparison.module.css";

const MODELS = [
  { name: "Wallet warnings", approach: "Help you inspect a transaction before signing.", boundary: "A stolen seed can sign elsewhere, outside that interface." },
  { name: "Multisig", approach: "Require a signing threshold for each transaction.", boundary: "Routine transfers depend on the configured quorum." },
  { name: "Exchange custody", approach: "Let a custodian operate account controls and recovery.", boundary: "The custodian holds the keys and controls withdrawals." },
  { name: "Latch", approach: "Enforce destination rules, limits, and an intervention window on-chain.", boundary: "You manage separate owner, guardian, and safe-address keys. Only vault funds are covered." },
];

export function Comparison() {
  return (
    <LandingSection id="comparison" eyebrow="A different control model" title={<>Keep your wallet.<br />{" "}Change what a key can do.</>}>
      <div className={styles.grid}>
        {MODELS.map(({ name, approach, boundary }) => (
          <article key={name} className={[styles.model, name === "Latch" && styles.veto].filter(Boolean).join(" ")}>
            <h3>{name === "Latch" && <LogoMark />} {name}</h3>
            <p>{approach}</p>
            <div className={styles.boundary}><span>The tradeoff</span><p>{boundary}</p></div>
          </article>
        ))}
      </div>
    </LandingSection>
  );
}
