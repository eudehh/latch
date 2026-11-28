"use client";

import Link from "next/link";

import { SidebarCollapseIcon } from "@/components/latch/icons";
import { LatchLogo } from "@/components/latch/LatchLogo";
import { Button } from "@/components/ui/button";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail, useSidebar } from "@/components/ui/sidebar";

import { NAV_GROUPS } from "./nav";
import { NetworkBadge } from "./NetworkBadge";
import { SidebarNavGroup } from "./SidebarNavGroup";
import { WalletMenu } from "./WalletMenu";

export function AppSidebar() {
  const { state, toggleSidebar, isMobile, setOpenMobile } = useSidebar();
  return (
    <Sidebar collapsible="icon" className="border-r-0!">
      <SidebarHeader className="relative h-20 flex-row items-center justify-between gap-3 px-4 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <Link href="/app" aria-label="Latch overview" onClick={() => { if (isMobile) setOpenMobile(false); }} className="flex min-h-11 min-w-0 items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none group-data-[collapsible=icon]:hidden">
          <LatchLogo />
        </Link>
        <Button
          variant="ghost"
          onClick={toggleSidebar}
          aria-label={isMobile ? "Close sidebar" : state === "expanded" ? "Collapse sidebar" : "Expand sidebar"}
          className="size-10"
        >
          <SidebarCollapseIcon className="size-5 transition-transform group-data-[collapsible=icon]:rotate-180" />
        </Button>
      </SidebarHeader>

      <SidebarContent className="gap-3 px-4 py-3 group-data-[collapsible=icon]:overflow-auto!">
        {NAV_GROUPS.map((group) => (
          <SidebarNavGroup key={group.label} group={group} />
        ))}
      </SidebarContent>

      <SidebarFooter className="gap-3 px-4 pt-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))]">
        <NetworkBadge />
        <WalletMenu />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
