import { Logo } from "@/ui";

import { LandingLink } from "./LandingLink";
import styles from "./PageHeader.module.css";

const NAVIGATION = [["How it works", "#features"], ["Guardian", "#guardian"], ["Security", "#security"], ["Pricing", "#pricing"], ["FAQ", "#faq"]] as const;

export function PageHeader() {
  return (
    <header className={styles.header}>
      <a href="#top" className={styles.brand} aria-label="Latch home"><Logo /></a>
      <nav className={styles.nav} aria-label="Main navigation">
        {NAVIGATION.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
      </nav>
      <LandingLink>Open app <span aria-hidden="true">↗</span></LandingLink>
    </header>
  );
}
