import type { ReactNode } from "react";

import styles from "./LandingSection.module.css";

export function LandingSection({ children, id, titleId, tone = "white" }: { children: ReactNode; id?: string; titleId: string; tone?: "white" | "tint" | "dark" }) {
  return <section id={id} aria-labelledby={titleId} className={`${styles.section} ${styles[tone]}`}><div className={styles.inner}>{children}</div></section>;
}
