import { LandingSection } from "./LandingSection";
import { StepCard } from "./StepCard";
import styles from "./HowItWorks.module.css";

export function HowItWorks() {
  return (
    <LandingSection id="how-it-works" eyebrow="How it works" title={<>Your wallet signs.<br />{" "}Your vault decides.</>} description="Set the rules before you need them. Keep a separate guardian key on a second device.">
      <ol className={styles.grid}>
        <StepCard step="01 / Vault" title="Put your rules on-chain." kind="vault" description="Deposit into a program-owned vault. Instant withdrawals go only to trusted destinations, within your rolling daily limit." />
        <StepCard step="02 / Alert" title="Make room to intervene." kind="alert" description="Other withdrawals wait through a timelock. Strict mode also requires guardian approval. An optional watchtower can flag activity and freeze." />
        <StepCard step="03 / Freeze & rescue" title="Pause. Then take control." kind="rescue" description="Freeze the vault to stop withdrawals. Your guardian can then rescue vault funds only to your pre-registered safe address." />
      </ol>
    </LandingSection>
  );
}
