import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { Icon } from "@/ui/Icon";

import styles from "./CasaLink.module.css";

export function CasaLink({ children = "Open app", href = "/app", secondary = false }: {
  children?: ReactNode;
  href?: string;
  secondary?: boolean;
}) {
  const className = `${styles.link} ${secondary ? styles.secondary : styles.primary}`;
  if (href.startsWith("#")) return <a href={href} className={className}>{children}</a>;
  return <Link to={href} className={className}>{children}<Icon as={ArrowUpRight} /></Link>;
}
