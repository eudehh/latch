import { LogoMark } from "@/ui/Logo";

import { CasaLink } from "./CasaLink";
import styles from "./FinalCta.module.css";

export function FinalCta() {
  return (
    <section id="try-latch" aria-labelledby="cta-title" className={styles.section}>
      <LogoMark className={styles.mark} />
      <p className={styles.eyebrow}>Calm by design.</p>
      <h2 id="cta-title">Your assets.<br />{" "}Your rules. Your control.</h2>
      <p className={styles.copy}>Explore the prototype with devnet tokens.</p>
      <CasaLink />
    </section>
  );
}
