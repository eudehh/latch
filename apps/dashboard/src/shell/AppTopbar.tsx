"use client";

import { usePathname } from "next/navigation";

import { SidebarTrigger } from "@/components/ui/sidebar";

import { currentNavItem } from "./nav";
import { ReadOnlyBadge } from "./ReadOnlyBadge";
import { SystemStatus } from "./SystemStatus";
import { WatchSearch } from "./WatchSearch";

export function AppTopbar() {
  const pathname = usePathname();
  const current = currentNavItem(pathname);
  const ownerApp = pathname.startsWith("/app");

  return (
    <header className="flex h-18 shrink-0 items-center justify-between gap-4 px-5 md:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger size="icon" className="shrink-0 md:hidden [&_svg]:size-5!" />
        <div className="flex min-w-0 flex-wrap items-end gap-x-4 gap-y-1">
          <div className="flex h-6 items-center gap-3">
            <current.icon className="size-4" />
            <span className="text-lg leading-6.5 font-medium">{current.name}</span>
          </div>
          <span className="hidden h-6 items-center text-xs text-muted-foreground lg:flex">{current.summary}</span>
          {ownerApp ? <ReadOnlyBadge /> : null}
        </div>
      </div>
      <div className="hidden items-center gap-4 md:flex">
        <SystemStatus />
        {ownerApp ? <WatchSearch /> : null}
      </div>
    </header>
  );
}
