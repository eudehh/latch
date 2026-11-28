import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";

import styles from "./HomePlaceholder.module.css";

/** Minimal placeholder to validate the public layout. The homepage gets its own build step. */
export function HomePlaceholder() {
  return (
    <section className={styles.hero}>
      <h1 className={styles.title}>
        Move only
        <br />
        when you allow it.
      </h1>
      <p className={styles.lede}>Programmable protection for your Solana wallet.</p>
      <Link to="/app" className={styles.cta}>
        Protect your wallet <ArrowUpRight size={18} strokeWidth={1.5} aria-hidden />
      </Link>
    </section>
  );
}
