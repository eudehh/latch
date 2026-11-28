import type { ReactNode } from "react";

import styles from "./LandingSection.module.css";

interface LandingSectionProps {
  id?: string;
  eyebrow?: string;
  title?: ReactNode;
  description?: string;
  tinted?: boolean;
  children: ReactNode;
}

export function LandingSection({ id, eyebrow, title, description, tinted, children }: LandingSectionProps) {
  return (
    <section id={id} aria-labelledby={title && id ? `${id}-title` : undefined} className={[styles.section, tinted && styles.tinted].filter(Boolean).join(" ")}>
      <div className={styles.inner}>
        {title && (
          <div className={styles.heading}>
            {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
            <h2 id={id ? `${id}-title` : undefined} className={styles.title}>{title}</h2>
            {description && <p className={styles.description}>{description}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
