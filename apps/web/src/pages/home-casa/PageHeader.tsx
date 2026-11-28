import { Link } from "react-router";

import { Logo } from "@/ui/Logo";

import { CasaLink } from "./CasaLink";
import styles from "./PageHeader.module.css";

export function PageHeader() {
  return (
    <header className={styles.header}>
      <Link to="/v2" aria-label="Latch home" className={styles.brand}><Logo /></Link>
      <nav aria-label="Main" className={styles.nav}>
        <a href="#how-it-works">How it works</a>
        <a href="#guardian">Guardian</a>
        <a href="#security-model">Security model</a>
      </nav>
      <div className={styles.actions}>
        <a href="#developers" className={styles.docs}>Developers</a>
        <CasaLink />
      </div>
    </header>
  );
}
