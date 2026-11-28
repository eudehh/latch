"use client";

import { SidebarMenuBadge } from "@/components/ui/sidebar";
import { useRequests, useSubjectVault } from "@/queries/hooks";

import type { NavBadge } from "./nav";

/** Live counts from the chain; nothing is shown until they are known. */
export function SidebarNavBadge({ kind }: { kind: NavBadge }) {
  const { vault } = useSubjectVault();
  const requests = useRequests(vault);
  if (kind === "frozen") {
    return vault?.status === "frozen" ? <SidebarMenuBadge className="text-emergency-ink">Frozen</SidebarMenuBadge> : null;
  }
  const open = requests.data?.filter((request) => request.live).length ?? 0;
  return open > 0 ? <SidebarMenuBadge aria-label={`${open} open requests`}>{open}</SidebarMenuBadge> : null;
}
