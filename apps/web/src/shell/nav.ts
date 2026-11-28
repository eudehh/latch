import { Activity, LayoutGrid, ListChecks, Siren, SlidersHorizontal, Wallet, type LucideIcon } from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** One-line purpose, shown as the page subtitle. */
  summary: string;
}

export const APP_NAV: NavItem[] = [
  { to: "/app", label: "Overview", icon: LayoutGrid, summary: "Your assets. Your rules. Your control." },
  { to: "/app/wallets", label: "Wallets", icon: Wallet, summary: "Every wallet you own or guard, and what protects it." },
  { to: "/app/policies", label: "Policies", icon: SlidersHorizontal, summary: "The rules your vaults enforce on-chain." },
  { to: "/app/requests", label: "Requests", icon: ListChecks, summary: "Withdrawals waiting out their timelock." },
  { to: "/app/emergency", label: "Emergency", icon: Siren, summary: "Freeze vaults and recover assets to safety." },
  { to: "/app/activity", label: "Activity", icon: Activity, summary: "Everything that happened, from the chain." },
];
