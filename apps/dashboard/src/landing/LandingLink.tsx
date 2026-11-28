import type { ReactNode } from "react";

import styles from "./LandingLink.module.css";

export function LandingLink({ children, href = "/app", secondary = false }: { children: ReactNode; href?: string; secondary?: boolean }) {
  return <a className={`${styles.link} ${secondary ? styles.secondary : ""}`} href={href}>{children}</a>;
}
