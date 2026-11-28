import type { ReactNode } from "react";

import styles from "./BentoCard.module.css";

export function BentoCard({ title, caption, size = "tall", children }: { title: string; caption: string; size?: "tall" | "short"; children: ReactNode }) {
  return (
    <article className={`${styles.card} ${styles[size]}`}>
      <header className={styles.header}>
        <h3>{title}</h3>
        <p>{caption}</p>
      </header>
      <div className={styles.visual}>{children}</div>
    </article>
  );
}
