import { CasaSection } from "./CasaSection";
import { Engraving, type EngravingKind } from "./Engraving";
import styles from "./HowItWorks.module.css";

const STEPS: { label: string; title: string; description: string; kind: EngravingKind }[] = [
  { label: "01 / Vault", title: "Put your rules on-chain.", kind: "vault", description: "Deposit into a program-owned vault. Instant withdrawals go only to trusted destinations, within your rolling daily limit." },
  { label: "02 / Alert", title: "Make room to intervene.", kind: "alert", description: "Other withdrawals wait through a timelock. Strict mode also requires guardian approval. An optional watchtower can flag activity and freeze." },
  { label: "03 / Freeze & rescue", title: "Pause. Then take control.", kind: "rescue", description: "Freeze the vault to stop withdrawals. Your guardian can then rescue vault funds only to your pre-registered safe address." },
];

export function HowItWorks() {
  return (
    <CasaSection id="how-it-works" eyebrow="How it works" title={<>Your wallet signs.<br />{" "}Your vault decides.</>} description="Set the rules before you need them. Keep a separate guardian key on a second device.">
      <ol className={styles.grid}>
        {STEPS.map(({ label, title, description, kind }) => (
          <li key={kind} className={styles.card}>
            <span className={styles.eyebrow}>{label}</span>
            <Engraving kind={kind} className={styles.art} />
            <div><h3>{title}</h3><p>{description}</p></div>
          </li>
        ))}
      </ol>
    </CasaSection>
  );
}
