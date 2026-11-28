import { FlaskConical, KeyRound, ScanLine, Wallet } from "lucide-react";

import { Icon } from "@/ui";

import { LandingSection } from "./LandingSection";
import styles from "./HonestLimits.module.css";

const LIMITS = [
  { icon: FlaskConical, title: "A prototype, not a promise.", copy: "Built for devnet testing. Unaudited. Do not use with real funds. Deployment and network availability depend on the app configuration." },
  { icon: Wallet, title: "Protection starts with a deposit.", copy: "Only funds deposited in a Latch vault follow its rules. Connecting your wallet alone does not protect its assets." },
  { icon: ScanLine, title: "A deliberately narrow MVP.", copy: "One supported SPL mint, using the classic SPL Token program. No coverage for every token, NFT, or asset in your wallet." },
  { icon: KeyRound, title: "Your keys still need care.", copy: "Keep the guardian and safe-address keys separate from your owner seed. Latch does not solve the loss or compromise of all your keys." },
];

export function HonestLimits() {
  return (
    <LandingSection id="limits" tinted eyebrow="Honest limits" title={<>Know the boundaries.<br />{" "}Before you deposit.</>}>
      <div className={styles.grid}>
        {LIMITS.map(({ icon, title, copy }) => (
          <article key={title} className={styles.limit}><Icon as={icon} /><div><h3>{title}</h3><p>{copy}</p></div></article>
        ))}
      </div>
    </LandingSection>
  );
}
