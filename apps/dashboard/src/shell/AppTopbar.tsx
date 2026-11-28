"use client";

import { usePathname } from "next/navigation";
import { RadioTowerIcon, SearchIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

import { currentNavItem } from "./nav";
import { ReadOnlyBadge } from "./ReadOnlyBadge";
import { SystemStatus } from "./SystemStatus";
import { WatchSearch } from "./WatchSearch";

export function AppTopbar() {
  const pathname = usePathname();
  const current = currentNavItem(pathname);
  const ownerApp = pathname.startsWith("/app");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchId = useId();
  const search = useRef<HTMLDivElement>(null);
  const reveal = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (searchOpen) search.current?.querySelector("input")?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!ownerApp) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ownerApp]);

  return (
    <header
      className="grid min-h-18 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-3 md:px-6"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !searchOpen) return;
        setSearchOpen(false);
        reveal.current?.focus();
      }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger size="icon" className="shrink-0 md:hidden [&_svg]:size-5!" />
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <current.icon aria-hidden className="hidden size-4 shrink-0 sm:block" />
            <span className="text-lg leading-6.5 font-medium">{current.name}</span>
          </div>
          <span className="hidden min-w-0 truncate text-xs text-muted-foreground 2xl:block">{current.summary}</span>
          {ownerApp ? <ReadOnlyBadge /> : null}
        </div>
      </div>
      <Button
        ref={reveal}
        variant="ghost"
        size="icon"
        className="size-11 xl:hidden"
        aria-label={ownerApp ? "Watch a vault" : "System status"}
        aria-controls={searchId}
        aria-expanded={searchOpen}
        onClick={() => setSearchOpen((open) => !open)}
      >
        {ownerApp ? <SearchIcon aria-hidden /> : <RadioTowerIcon aria-hidden />}
      </Button>
      <div
        ref={search}
        id={searchId}
        hidden={!searchOpen}
        className={cn(searchOpen ? "flex" : "hidden", "col-span-2 min-w-0 flex-col gap-3 pb-1 xl:col-span-1 xl:flex xl:flex-row xl:items-center xl:gap-4 xl:pb-0")}
      >
        <SystemStatus />
        {ownerApp ? <WatchSearch /> : null}
      </div>
    </header>
  );
}
