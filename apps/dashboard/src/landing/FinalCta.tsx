import { LandingLink } from "./LandingLink";
import { LandingSection } from "./LandingSection";
import styles from "./FinalCta.module.css";

export function FinalCta() {
  return (
    <LandingSection titleId="cta-title">
      <div className={styles.cta}>
        <span className={styles.mark} aria-hidden="true" />
        <h2 id="cta-title">Your assets. Your rules. Your control.</h2>
        <div className={styles.actions}>
          <LandingLink>Try Latch <span aria-hidden="true">↗</span></LandingLink>
          <LandingLink href="#pricing" secondary>Compare plans</LandingLink>
        </div>
      </div>
    </LandingSection>
  );
}
