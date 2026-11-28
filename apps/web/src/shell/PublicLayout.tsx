import { ArrowUpRight } from "lucide-react";
import { Link, Outlet } from "react-router";

import { Atmosphere, Icon, Logo } from "@/ui";

import styles from "./PublicLayout.module.css";

export function PublicLayout() {
  return (
    <div className={styles.page}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Atmosphere variant="hero" />
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" aria-label="Latch home" className={styles.brand}><Logo /></Link>
          <nav aria-label="Main">
            <ul className={styles.links}>
              <li><a href="/#how-it-works">How it works</a></li>
              <li><a href="/#security-model">Security model</a></li>
              <li><a href="/#developers">Developers</a></li>
            </ul>
          </nav>
          <Link to="/app" className={styles.cta}>Open app <Icon as={ArrowUpRight} /></Link>
        </div>
      </header>
      <main id="main" className={styles.main}><Outlet /></main>
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <Link to="/" aria-label="Latch home" className={styles.brand}><Logo /></Link>
          <p className={styles.fine}>Prototype - unaudited - do not use with real funds</p>
          <a className={styles.topLink} href="#main">Back to top ↑</a>
        </div>
      </footer>
    </div>
  );
}
