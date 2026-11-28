import { Check, Clock3, Fingerprint, LockKeyhole, MoveRight, Snowflake } from "lucide-react";

import { Icon, SampleBadge } from "@/ui";

import styles from "./StepIllustration.module.css";

export type IllustrationKind = "vault" | "alert" | "rescue";

export function StepIllustration({ kind }: { kind: IllustrationKind }) {
  return (
    <figure className={styles.illustration} aria-label={`${kind} illustration`}>
      <div className={styles.caption}><span>Policy preview</span><SampleBadge /></div>
      {kind === "vault" && (
        <div className={styles.panel}>
          <div className={styles.row}><Icon as={LockKeyhole} /><strong>Trusted destinations</strong></div>
          <div className={styles.row}><span>Everyday wallet</span><Icon as={Check} /><span>Allowed</span></div>
          <div className={styles.row}><span>New destination</span><Icon as={Clock3} /><span>Must wait</span></div>
        </div>
      )}
      {kind === "alert" && (
        <div className={styles.panel}>
          <div className={styles.row}><Icon as={Clock3} /><strong>Withdrawal requested</strong></div>
          <div className={styles.timeline}><span /><span /><span /></div>
          <div className={styles.row}><span>Timelock</span><span>Time to intervene</span></div>
          <div className={styles.row}><Icon as={Fingerprint} /><span>Strict mode: guardian approval</span></div>
        </div>
      )}
      {kind === "rescue" && (
        <div className={styles.panel}>
          <div className={styles.row}><Icon as={Snowflake} /><strong>Vault frozen</strong></div>
          <div className={styles.route}><span>Vault</span><Icon as={MoveRight} /><Icon as={LockKeyhole} /><span>Safe address</span></div>
          <div className={styles.row}><Icon as={Check} /><span>Only the registered destination</span></div>
        </div>
      )}
    </figure>
  );
}
