import { createBrowserRouter, type RouteObject } from "react-router";

import { HomePlaceholder } from "@/pages/HomePlaceholder";
import { NotFound } from "@/pages/NotFound";
import { PublicLayout } from "@/shell/PublicLayout";

// The app (and the Solana stack) loads only when an /app route is visited.
// The Buffer polyfill is awaited as its own chunk FIRST: the bundler does not
// guarantee import order inside a chunk, and web3.js/the SDK need Buffer at load.
const app = () => import("./polyfills").then(() => import("./app-routes"));
const lazy = <K extends keyof Awaited<ReturnType<typeof app>>>(key: K) => async () => {
  const mod = await app();
  const Component = mod[key] as React.ComponentType;
  return { Component };
};

export const routes: RouteObject[] = [
  { element: <PublicLayout />, children: [{ path: "/", element: <HomePlaceholder /> }] },
  {
    lazy: lazy("SolanaBoundary"),
    children: [
      {
        path: "/app",
        lazy: lazy("AppShell"),
        children: [
          { index: true, lazy: lazy("OverviewPage") },
          { path: "wallets", lazy: lazy("WalletsPage") },
          { path: "policies", lazy: lazy("PoliciesPage") },
          { path: "requests", lazy: lazy("RequestsPage") },
          { path: "emergency", lazy: lazy("EmergencyPage") },
          { path: "activity", lazy: lazy("ActivityPage") },
          { path: "*", lazy: lazy("NotFound") },
        ],
      },
      {
        path: "/guardian",
        lazy: lazy("GuardianLayout"),
        children: [
          { index: true, lazy: lazy("GuardianPage") },
          { path: "sign", lazy: lazy("GuardianSignPage") },
        ],
      },
      ...(import.meta.env.DEV || import.meta.env.VITE_INTERNAL_PREVIEW === "true" ? [{ path: "/_system", lazy: lazy("SystemPreview") }] : []),
    ],
  },
  { element: <PublicLayout />, children: [{ path: "*", element: <NotFound /> }] },
];

export const createRouter = () => createBrowserRouter(routes);
