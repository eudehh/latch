import { Check, Clock3, Fingerprint, LockKeyhole } from "lucide-react";

import { SampleBadge } from "@/ui/Feedback";
import { Icon } from "@/ui/Icon";

import { CasaSection } from "./CasaSection";
import styles from "./FeatureRows.module.css";

export function FeatureRows() {
  return (
    <CasaSection id="the-problem" eyebrow="The problem" title={<>A signature proves you have a key.<br />{" "}It shouldn&apos;t give that key unlimited control.</>}>
      <div className={styles.rows}>
        <article className={styles.row}>
          <div className={styles.copy}><h3>Move only when you allow it.</h3><p>Keep your wallet. Change what a key can do. Trusted destinations and a rolling daily limit make room for everyday withdrawals, with rules enforced by the Solana program.</p><a href="#security-model">Explore the security model <span aria-hidden="true">↗</span></a></div>
          <figure className={styles.visual} aria-label="Sample withdrawal policy">
            <div className={styles.caption}><span>Policy preview</span><SampleBadge /></div>
            <div className={styles.sheet}>
              <div className={styles.sheetHeading}><Icon as={LockKeyhole} /><span>Your vault. Your rules.</span></div>
              <div className={styles.policy}><span>Trusted destinations</span><span><Icon as={Check} />Required</span></div>
              <div className={styles.policy}><span>Rolling daily limit</span><span><Icon as={Check} />Enforced</span></div>
              <div className={styles.policy}><span>New destination</span><span><Icon as={Clock3} />Must wait</span></div>
            </div>
          </figure>
        </article>
        <article className={styles.row}>
          <div className={styles.copy}><h3>One wallet to use.<br />{" "}A second key to intervene.</h3><p>Other withdrawals wait through a timelock. In strict mode, your guardian must also approve. An optional watchtower can freeze the vault, but can never move funds.</p><a href="#guardian">Meet your guardian <span aria-hidden="true">↗</span></a></div>
          <figure className={styles.visual} aria-label="Sample intervention window">
            <div className={styles.caption}><span>Intervention window</span><SampleBadge /></div>
            <div className={styles.sheet}>
              <div className={styles.sheetHeading}><Icon as={Clock3} /><span>The withdrawal waits.</span></div>
              <ol className={styles.timeline}><li>Request</li><li>Timelock</li><li>Execution</li></ol>
              <div className={styles.guardian}><Icon as={Fingerprint} /><div>Guardian approval<p>On your second device · strict mode</p></div></div>
            </div>
          </figure>
        </article>
      </div>
    </CasaSection>
  );
}
