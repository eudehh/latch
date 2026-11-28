import { Link, Outlet } from "react-router";

import { Atmosphere, Logo } from "@/ui";

import styles from "./PublicLayout.module.css";

/** Minimal public chrome: its own navigation, no app shell. */
export function PublicLayout() {
  return (
    <div className={styles.page}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Atmosphere variant="hero" />
      <header className={styles.header}>
        <Link to="/" aria-label="VETO home" className={styles.brand}>
          <Logo />
        </Link>
        <nav aria-label="Main">
          <ul className={styles.links}>
            <li>
              <a href="#how-it-works">How it works</a>
            </li>
            <li>
              <Link to="/app">Open app</Link>
            </li>
          </ul>
        </nav>
      </header>
      <main id="main" className={styles.main}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <Logo className={styles.footerLogo} />
        <span className={styles.rule} aria-hidden />
        <p className={styles.fine}>Prototype · unaudited · do not use with real funds</p>
      </footer>
    </div>
  );
}
