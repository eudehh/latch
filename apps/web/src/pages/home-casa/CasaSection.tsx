import type { ReactNode } from "react";

import styles from "./CasaSection.module.css";

export function CasaSection({ id, eyebrow, title, description, tone, children }: {
  id: string;
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  tone?: "dark" | "warm";
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={[styles.section, tone && styles[tone]].filter(Boolean).join(" ")}>
      <div className={styles.inner}>
        <div className={styles.heading}>
          {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
          <h2 id={`${id}-title`}>{title}</h2>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}
