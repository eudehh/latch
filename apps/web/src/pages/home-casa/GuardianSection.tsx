import { useState } from "react";

import { Icon } from "@/ui/Icon";

import { GuardianPhone } from "./GuardianPhone";
import { GUARDIAN_FEATURES, type GuardianFeature } from "./guardian-features";
import styles from "./GuardianSection.module.css";

export function GuardianSection() {
  const [active, setActive] = useState<GuardianFeature>(GUARDIAN_FEATURES[0]);
  return (
    <section id="guardian" aria-labelledby="guardian-title" className={styles.section}>
      <div className={styles.inner}>
        <div className={styles.content}>
          <p className={styles.eyebrow}>Solana Seeker · in progress</p>
          <h2 id="guardian-title">Your guardian lives<br />{" "}on a second<br />{" "}device.</h2>
          <p className={styles.lede}>Approve, freeze and rescue from your phone.</p>
          <p className={styles.disclosure}>Native Seeker app concept; not shipped. These are illustrative screens, not a connected guardian.</p>
          <div className={styles.accordion}>
            {GUARDIAN_FEATURES.map((feature) => {
              const expanded = active.id === feature.id;
              return (
                <div key={feature.id} className={`${styles.item} ${expanded ? styles.active : ""}`}>
                  <h3><button type="button" id={`guardian-${feature.id}-button`} aria-expanded={expanded} aria-controls={`guardian-${feature.id}-panel`} onClick={() => setActive(feature)}><Icon as={feature.icon} /><span>{feature.title}</span></button></h3>
                  <div id={`guardian-${feature.id}-panel`} role="region" aria-labelledby={`guardian-${feature.id}-button`} hidden={!expanded} className={styles.panel}>
                    <p>{feature.body}</p>
                    <a href={feature.href} aria-label={`Learn more about ${feature.title.toLowerCase()}`}>Learn more <span aria-hidden="true">↗</span></a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className={styles.phoneColumn}><GuardianPhone feature={active} /></div>
      </div>
    </section>
  );
}
