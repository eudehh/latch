import { LandingLink } from "./LandingLink";
import { LandingSection } from "./LandingSection";
import styles from "./FinalCta.module.css";

export function FinalCta() {
  return (
    <LandingSection titleId="cta-title">
      <div className={styles.cta}><h2 id="cta-title">Your assets. Your rules.<br /> Your control.</h2><LandingLink>Try it on devnet <span aria-hidden="true">↗</span></LandingLink></div>
    </LandingSection>
  );
}
