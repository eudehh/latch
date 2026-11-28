import { Link } from "react-router";

import { Logo } from "@/ui/Logo";

import styles from "./PageFooter.module.css";

export function PageFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.top}>
        <Link to="/v2" aria-label="Latch home"><Logo /></Link>
        <p>Move only when you allow it.</p>
        <nav aria-label="Footer"><a href="#security-model">Security model</a><a href="#limits">Honest limits</a><a href="#developers">Developers</a></nav>
      </div>
      <div className={styles.fine}><p>Prototype · unaudited · do not use with real funds</p><p>Only assets deposited in a vault follow its rules.</p></div>
    </footer>
  );
}
