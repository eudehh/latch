import { HeroVault } from "./HeroVault";
import { LandingLink } from "./LandingLink";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}><span aria-hidden>✳</span>Self-custody, with a freeze button.</p>
          <h1 id="hero-title" className={styles.title}>Your seed leaked.<br />{" "}<span>Your funds didn&apos;t.</span></h1>
          <p className={styles.lede}>Move only when you allow it.</p>
          <p className={styles.description}>A Solana vault with rules enforced on-chain. Keep your wallet. Give your guardian time to step in.</p>
          <div className={styles.actions}><LandingLink>Try the prototype</LandingLink><LandingLink secondary>How it works</LandingLink></div>
          <p className={styles.disclosure}>Devnet prototype · unaudited</p>
        </div>
        <HeroVault />
      </div>
    </section>
  );
}
