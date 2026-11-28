import { ChevronDown } from "lucide-react";

import { Icon } from "@/ui/Icon";

import { CasaLink } from "./CasaLink";
import { Engraving } from "./Engraving";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <Engraving kind="vault" className={styles.leftArt} />
      <Engraving kind="rescue" className={styles.rightArt} />
      <div className={styles.copy}>
        <p className={styles.eyebrow}>Self-custody, with a freeze button.</p>
        <h1 id="hero-title">Your seed leaked.<br />{" "}Your funds <span>didn&apos;t.</span></h1>
        <p className={styles.lede}>A Solana vault with rules enforced on-chain.<br className={styles.desktopBreak} /> Keep your wallet. Give your guardian time to step in.</p>
        <div className={styles.actions}><CasaLink /><CasaLink href="#how-it-works" secondary>How it works</CasaLink></div>
        <p className={styles.disclosure}>Devnet prototype · unaudited</p>
      </div>
      <a href="#how-it-works" aria-label="Explore how Latch works" className={styles.scroll}><Icon as={ChevronDown} /></a>
    </section>
  );
}
