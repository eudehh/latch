import { AttackCard } from "./AttackCard";
import { HeroLandscape } from "./HeroLandscape";
import { LandingLink } from "./LandingLink";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <section id="top" className={styles.hero} aria-labelledby="hero-title">
      <HeroLandscape />
      <div className={styles.veil} aria-hidden="true" />
      <div className={styles.content}>
        <h1 id="hero-title">Your seed leaked.<br /> Your funds <em>didn't.</em></h1>
        <p className={styles.lede}>A Solana vault with rules a stolen key can't break: trusted destinations, a daily limit, a timelock, and a guardian who can freeze and rescue.</p>
        <div className={styles.actions}>
          <LandingLink>Try it on devnet <span aria-hidden="true">↗</span></LandingLink>
          <LandingLink href="#demo" secondary>Watch the demo</LandingLink>
        </div>
        <p className={styles.strip}>Solana devnet prototype · Open source · Unaudited</p>
        <AttackCard />
      </div>
      <a href="#how" className={styles.scroll} aria-label="Explore how Latch works"><span aria-hidden="true">↓</span></a>
    </section>
  );
}
