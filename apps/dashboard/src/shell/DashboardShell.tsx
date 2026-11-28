"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";

import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProviders } from "@/integrations/providers";

import { AppSidebar } from "./AppSidebar";
import { AppTopbar } from "./AppTopbar";
import { Toasts } from "./Toasts";

const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribeDesktop(onChange: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const desktopSnapshot = () => window.matchMedia(DESKTOP_QUERY).matches;
const serverSnapshot = () => true;

/** Medesk frame: inset sidebar, rounded content panel with its own topbar. Everything below is client-only Solana code. */
export function DashboardShell({ children }: { children: ReactNode }) {
  const desktop = useSyncExternalStore(subscribeDesktop, desktopSnapshot, serverSnapshot);
  const [sidebarOpen, setSidebarOpen] = useState<boolean | undefined>();
  return (
    <AppProviders>
      <TooltipProvider>
        <SidebarProvider open={sidebarOpen ?? desktop} onOpenChange={setSidebarOpen} className="latch-dashboard no-scrollbar h-dvh min-h-0 overflow-hidden">
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2">
            Skip to content
          </a>
          <AppSidebar />
          <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-sidebar p-0 md:p-2 md:pl-0">
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background md:rounded-xl">
              <AppTopbar />
              <Toasts />
              <div id="main" tabIndex={-1} className="relative min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain outline-none">
                {children}
              </div>
            </div>
          </main>
        </SidebarProvider>
      </TooltipProvider>
    </AppProviders>
  );
}
