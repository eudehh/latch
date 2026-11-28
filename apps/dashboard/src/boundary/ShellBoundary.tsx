"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";

// The Buffer polyfill is awaited as its own module FIRST: web3.js and the SDK need
// Buffer at load, and nothing Solana-related is ever rendered on the server.
const DashboardShell = dynamic(
  () => import("@/polyfills").then(() => import("@/shell/DashboardShell")).then((m) => m.DashboardShell),
  { ssr: false, loading: () => <div className="h-svh bg-sidebar" aria-busy="true" aria-label="Loading Latch" /> },
);

export function ShellBoundary({ children }: { children: ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
