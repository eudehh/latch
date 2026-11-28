import { Logo, SampleBadge } from "@/ui";

import { GuardianScreen } from "./GuardianScreen";
import { GUARDIAN_TABS, type GuardianTab } from "./guardian-tabs";
import styles from "./GuardianPhone.module.css";

export function GuardianPhone({ active }: { active: GuardianTab }) {
  return (
    <div className={styles.position}>
      <div className={styles.phone}>
        <span className={styles.mute} aria-hidden="true" /><span className={styles.volumeUp} aria-hidden="true" />
        <span className={styles.volumeDown} aria-hidden="true" /><span className={styles.power} aria-hidden="true" />
        <div className={styles.bezel}><div className={styles.glass}>
          <div className={styles.status} aria-hidden="true"><span>9:41</span><span>▴ ▰</span></div>
          <div className={styles.island} aria-hidden="true"><span /></div>
          <div className={styles.appHeader}><Logo className={styles.brand} /><SampleBadge /></div>
          {GUARDIAN_TABS.map((item) => (
            <div key={item.id} role="tabpanel" id={`guardian-panel-${item.id}`} aria-labelledby={`guardian-tab-${item.id}`}
              tabIndex={0} className={styles.screen} hidden={active !== item.id} inert={active !== item.id}>
              <GuardianScreen kind={item.id} />
            </div>
          ))}
          <div className={styles.homeIndicator} aria-hidden="true" />
        </div></div>
      </div>
    </div>
  );
}
