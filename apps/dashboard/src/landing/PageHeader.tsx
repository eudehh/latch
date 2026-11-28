import { LogoMark } from "./LogoMark";
import { Wordmark } from "./Wordmark";
import styles from "./PageHeader.module.css";

const NAVIGATION = [["How it works", "#features"], ["Guardian", "#guardian"], ["Security", "#security"], ["Pricing", "#pricing"], ["FAQ", "#faq"]] as const;

export function PageHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <a href="#top" className={styles.brand} aria-label="Latch home"><LogoMark size={24} /><Wordmark height={15} /></a>
        <nav className={styles.nav} aria-label="Main navigation">
          {NAVIGATION.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <div className={styles.actions}>
          <a href="#demo" className={styles.text}>Demo</a>
          <a href="/guardian" className={styles.soft}>I&apos;m a guardian</a>
          <a href="/app" className={styles.solid}>Get started</a>
        </div>
      </div>
    </header>
  );
}
