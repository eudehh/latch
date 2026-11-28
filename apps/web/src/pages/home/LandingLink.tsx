import { ArrowDown, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { Icon } from "@/ui";

import styles from "./LandingLink.module.css";

export function LandingLink({ children, secondary = false }: { children: ReactNode; secondary?: boolean }) {
  if (secondary) {
    return <a className={styles.secondary} href="#how-it-works">{children}<Icon as={ArrowDown} /></a>;
  }
  return <Link to="/app" className={styles.primary}>{children}<Icon as={ArrowUpRight} /></Link>;
}
