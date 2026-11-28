import type { ReactNode } from "react";

import styles from "./SectionHeading.module.css";

export function SectionHeading({ id, eyebrow, title, lede, center = false }: { id: string; eyebrow?: string; title: ReactNode; lede?: ReactNode; center?: boolean }) {
  return (
    <div className={`${styles.heading} ${center ? styles.center : ""}`}>
      {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
      <h2 id={id}>{title}</h2>
      {lede && <p className={styles.lede}>{lede}</p>}
    </div>
  );
}
