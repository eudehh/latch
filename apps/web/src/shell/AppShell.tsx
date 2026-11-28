import { useWallet } from "@solana/wallet-adapter-react";
import { Menu } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";

import { Atmosphere, Button, Dialog, Icon, Logo } from "@/ui";

import styles from "./AppShell.module.css";
import { ConnectGate } from "./ConnectGate";
import { NetworkBadge } from "./NetworkBadge";
import { APP_NAV } from "./nav";
import { SystemStatus } from "./SystemStatus";
import { Toasts } from "./Toasts";
import { WalletMenu } from "./WalletMenu";

/** Authenticated application shell shared by every app page. */
export function AppShell() {
  const { connected } = useWallet();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = APP_NAV.find((n) => n.to === pathname) ?? APP_NAV[0]!;

  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Atmosphere />

      <aside className={styles.sidebar} aria-label="Primary">
        <NavLink to="/" className={styles.brand} aria-label="Latch home">
          <Logo />
        </NavLink>
        <NavList />
        <NetworkBadge />
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <Button
            variant="secondary"
            size="sm"
            className={styles.menuButton}
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
            icon={<Icon as={Menu} />}
          />
          <div className={styles.heading}>
            <h1 className={styles.title}>{current.label}</h1>
            <p className={styles.summary}>{current.summary}</p>
          </div>
          <div className={styles.actions}>
            <SystemStatus />
            <WalletMenu />
          </div>
        </header>

        <main id="main" className={styles.content} tabIndex={-1}>
          {connected ? <Outlet /> : <ConnectGate />}
        </main>
      </div>

      <Dialog open={menuOpen} onClose={() => setMenuOpen(false)} title="Navigate" variant="sheet">
        <NavList onNavigate={() => setMenuOpen(false)} />
        <NetworkBadge />
      </Dialog>

      <Toasts />
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav>
      <ul className={styles.nav}>
        {APP_NAV.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to === "/app"}
              onClick={onNavigate}
              className={({ isActive }) => [styles.navLink, isActive && styles.active].filter(Boolean).join(" ")}
            >
              <Icon as={item.icon} size={19} />
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
