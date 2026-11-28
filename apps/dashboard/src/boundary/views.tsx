"use client";

import dynamic from "next/dynamic";

import { ViewLoading } from "./ViewLoading";

// One lazy, client-only entry per route. Each waits for the Buffer polyfill before
// loading Solana code (see ShellBoundary). next/dynamic needs literal arguments.
export const OverviewScreen = dynamic(() => import("@/polyfills").then(() => import("@/views/overview/OverviewView")).then((m) => m.OverviewView), {
  ssr: false,
  loading: ViewLoading,
});
export const RequestsScreen = dynamic(() => import("@/polyfills").then(() => import("@/views/requests/RequestsView")).then((m) => m.RequestsView), {
  ssr: false,
  loading: ViewLoading,
});
export const PoliciesScreen = dynamic(() => import("@/polyfills").then(() => import("@/views/policies/PoliciesView")).then((m) => m.PoliciesView), {
  ssr: false,
  loading: ViewLoading,
});
export const ActivityScreen = dynamic(() => import("@/polyfills").then(() => import("@/views/activity/ActivityView")).then((m) => m.ActivityView), {
  ssr: false,
  loading: ViewLoading,
});
export const EmergencyScreen = dynamic(() => import("@/polyfills").then(() => import("@/views/emergency/EmergencyView")).then((m) => m.EmergencyView), {
  ssr: false,
  loading: ViewLoading,
});
export const WalletsScreen = dynamic(() => import("@/polyfills").then(() => import("@/views/wallets/WalletsView")).then((m) => m.WalletsView), {
  ssr: false,
  loading: ViewLoading,
});
export const GuardianScreen = dynamic(() => import("@/polyfills").then(() => import("@/guardian/GuardianView")).then((m) => m.GuardianView), {
  ssr: false,
  loading: ViewLoading,
});
export const GuardianSignScreen = dynamic(() => import("@/polyfills").then(() => import("@/guardian/sign/GuardianSignView")).then((m) => m.GuardianSignView), {
  ssr: false,
  loading: ViewLoading,
});
export const DevelopersScreen = dynamic(() => import("@/polyfills").then(() => import("@/views/developers/DevelopersView")).then((m) => m.DevelopersView), {
  ssr: false,
  loading: ViewLoading,
});
