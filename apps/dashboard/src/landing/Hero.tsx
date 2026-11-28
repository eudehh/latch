import Image from "next/image";

import { LandingLink } from "./LandingLink";
import styles from "./Hero.module.css";

const PILLAR = { width: 1005, height: 1769 };

export function Hero() {
  return (
    <section id="top" className={styles.hero} aria-labelledby="hero-title">
      <Image src="/landing/latch-pillar-left.jpg" alt="" priority sizes="(max-width: 960px) 50vw, 30vw" {...PILLAR} className={`${styles.pillar} ${styles.left}`} />
      <Image src="/landing/latch-pillar-right.jpg" alt="" priority sizes="(max-width: 960px) 50vw, 30vw" {...PILLAR} className={`${styles.pillar} ${styles.right}`} />
      <div className={styles.content}>
        <h1 id="hero-title">Your seed leaked.<br /> Your funds <em>didn&apos;t.</em></h1>
        <p className={styles.lede}>A Solana vault with rules a stolen key can&apos;t break: trusted destinations, a daily limit, a timelock, and a guardian who can freeze and rescue.</p>
        <div className={styles.actions}>
          <LandingLink>Try Latch <span aria-hidden="true">↗</span></LandingLink>
          <LandingLink href="#demo" secondary>Watch the demo</LandingLink>
        </div>
        <p className={styles.strip}>Built on Solana · Open source · Devnet</p>
      </div>
    </section>
  );
}
