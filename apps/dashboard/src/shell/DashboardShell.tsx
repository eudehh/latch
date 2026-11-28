"use client";

import type { CSSProperties, ReactNode } from "react";

import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProviders } from "@/integrations/providers";

import { AppSidebar } from "./AppSidebar";
import { AppTopbar } from "./AppTopbar";
import { Toasts } from "./Toasts";

const SIDEBAR_SIZE = { "--sidebar-width": "17.25rem", "--sidebar-width-icon": "5.125rem" } as CSSProperties;

/** Medesk frame: inset sidebar, rounded content panel with its own topbar. Everything below is client-only Solana code. */
export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <AppProviders>
      <TooltipProvider>
        <SidebarProvider defaultOpen className="no-scrollbar h-svh overflow-hidden" style={SIDEBAR_SIZE}>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2">
            Skip to content
          </a>
          <AppSidebar />
          <main className="flex flex-1 flex-col overflow-hidden bg-sidebar p-0 md:p-2 md:pl-0">
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background md:rounded-xl">
              <AppTopbar />
              <div id="main" tabIndex={-1} className="flex-1 overflow-y-auto outline-none">
                {children}
              </div>
            </div>
          </main>
          <Toasts />
        </SidebarProvider>
      </TooltipProvider>
    </AppProviders>
  );
}
