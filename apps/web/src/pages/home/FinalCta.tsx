import { LogoMark } from "@/ui";

import { LandingLink } from "./LandingLink";
import { LandingSection } from "./LandingSection";
import styles from "./FinalCta.module.css";

export function FinalCta() {
  return (
    <LandingSection id="try-latch" tinted>
      <div className={styles.content}>
        <div><LogoMark className={styles.mark} /><h2>Your assets.<br />{" "}Your rules. Your control.</h2><p>Explore the prototype with devnet tokens.</p></div>
        <div className={styles.action}><LandingLink>Open app</LandingLink><span>Calm by design.</span></div>
      </div>
    </LandingSection>
  );
}
