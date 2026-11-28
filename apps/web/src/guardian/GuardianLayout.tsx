import { Link, Outlet } from "react-router";

import { NetworkBadge } from "@/shell/NetworkBadge";
import { Toasts } from "@/shell/Toasts";
import { Atmosphere, Logo } from "@/ui";

import styles from "./GuardianLayout.module.css";

/** Chrome for the second device: no owner wallet, no app navigation. */
export function GuardianLayout() {
  return (
    <div className={styles.page}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Atmosphere />
      <header className={styles.header}>
        <Link to="/" aria-label="Latch home">
          <Logo />
        </Link>
        <nav aria-label="Guardian">
          <ul className={styles.links}>
            <li>
              <Link to="/guardian">Vaults</Link>
            </li>
            <li>
              <Link to="/app">Owner app</Link>
            </li>
          </ul>
        </nav>
      </header>
      <main id="main" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <NetworkBadge />
      </footer>
      <Toasts />
    </div>
  );
}
