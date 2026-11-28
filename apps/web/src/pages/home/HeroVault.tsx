import { Check, CornerDownRight, Fingerprint, LockKeyhole } from "lucide-react";

import { ContourGlyph, Icon, SampleBadge, Surface } from "@/ui";

import styles from "./HeroVault.module.css";

export function HeroVault() {
  return (
    <figure className={styles.visual} aria-label="Illustration of a vault with a withdrawal waiting for guardian approval">
      <ContourGlyph seed="veto-landing" rings={7} strokeWidth={0.5} className={styles.contours} />
      <Surface className={styles.vault} padded={false}>
        <div className={styles.label}><Icon as={LockKeyhole} />Latch vault<SampleBadge /></div>
        <div className={styles.identity}><ContourGlyph seed="veto-vault" size={52} /><p>Your assets.<br />{" "}<span>Your rules.</span></p></div>
        <div className={styles.rule}><Icon as={Check} />Trusted destinations<span>Required</span></div>
        <div className={styles.rule}><Icon as={Check} />Daily limit<span>Enforced</span></div>
        <div className={styles.waiting}><Icon as={CornerDownRight} /><span>New destination?<br />{" "}<strong>The withdrawal waits.</strong></span><Icon as={LockKeyhole} /></div>
      </Surface>
      <div className={styles.guardian}><span className={styles.fingerprint}><Icon as={Fingerprint} /></span><span>Guardian approval<br />{" "}<strong>On your second device</strong></span></div>
      <figcaption>One wallet to use. A second key to intervene.</figcaption>
    </figure>
  );
}
