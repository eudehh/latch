//! Everything that needs Solana (web3.js, Anchor, wallet-adapter) lives behind
//! this lazily loaded boundary, so the public homepage never downloads it.

import { Outlet } from "react-router";

import { AppProviders } from "@/integrations/providers";

export function SolanaBoundary() {
  return (
    <AppProviders>
      <Outlet />
    </AppProviders>
  );
}

export { AppShell } from "@/shell/AppShell";
export { SystemPreview } from "@/pages/SystemPreview";
export * from "@/pages/placeholders";
export { NotFound } from "@/pages/NotFound";
