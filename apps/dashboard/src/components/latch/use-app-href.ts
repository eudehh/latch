"use client";

import { watchQuery } from "@/domain/viewer";
import { useWatchTarget } from "@/queries/hooks";

/** Owner-app links keep the read-only watch target; guardian links never carry it. */
export function useAppHref(href: string): string {
  const target = useWatchTarget();
  return href.startsWith("/app") ? `${href}${watchQuery(target)}` : href;
}
