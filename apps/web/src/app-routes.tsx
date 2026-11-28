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
export { OverviewPage } from "@/pages/overview/OverviewPage";
export { RequestsPage } from "@/pages/requests/RequestsPage";
export { ActivityPage } from "@/pages/activity/ActivityPage";
export { PoliciesPage } from "@/pages/policies";
export { EmergencyPage } from "@/pages/emergency";
export { WalletsPage } from "@/pages/wallets";
export { NotFound } from "@/pages/NotFound";
export { GuardianLayout } from "@/guardian/GuardianLayout";
export { GuardianPage } from "@/guardian/GuardianPage";
export { GuardianSignPage } from "@/guardian/sign/GuardianSignPage";
