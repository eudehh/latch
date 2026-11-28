import { CodeXml } from "lucide-react";
import type { ComponentType, SVGProps } from "react";

import * as Icons from "@/components/latch/icons";

export type NavIcon = ComponentType<SVGProps<SVGSVGElement>>;
export type NavBadge = "requests" | "frozen";

export interface NavItem {
  name: string;
  href: string;
  icon: NavIcon;
  /** One-line purpose, shown next to the page title. */
  summary: string;
  badge?: NavBadge;
}

export interface NavGroup {
  label: string;
  collapsible: boolean;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    collapsible: false,
    items: [
      { name: "Overview", href: "/app", icon: Icons.HomeIcon, summary: "Your assets. Your rules. Your control." },
      { name: "Activity", href: "/app/activity", icon: Icons.ClockIcon, summary: "Everything that happened, from the chain." },
    ],
  },
  {
    label: "Protection",
    collapsible: true,
    items: [
      { name: "Requests", href: "/app/requests", icon: Icons.TimelineCheckIcon, summary: "Withdrawals waiting out their timelock.", badge: "requests" },
      { name: "Policies", href: "/app/policies", icon: Icons.FadersHorizontalIcon, summary: "The rules your vault enforces on-chain." },
      { name: "Emergency", href: "/app/emergency", icon: Icons.WarningIcon, summary: "Freeze the vault and recover to safety.", badge: "frozen" },
    ],
  },
  {
    label: "Guardian",
    collapsible: true,
    items: [
      { name: "Guardian console", href: "/guardian", icon: Icons.ShieldCheckIcon, summary: "The second key: approve, cancel, freeze, rescue." },
      { name: "Co-sign", href: "/guardian/sign", icon: Icons.SealCheckIcon, summary: "Review and add the guardian's signature." },
    ],
  },
  {
    label: "Account",
    collapsible: true,
    items: [
      { name: "Wallets", href: "/app/wallets", icon: Icons.IdentificationBadgeIcon, summary: "Every vault you own or guard." },
      { name: "Developers", href: "/app/developers", icon: CodeXml, summary: "Program, token and watchtower details for integrating Latch." },
    ],
  },
];

export function currentNavItem(pathname: string): NavItem {
  const items = NAV_GROUPS.flatMap((group) => group.items);
  const exact = items.find((item) => item.href === pathname);
  const fallback = items[0] as NavItem;
  return exact ?? [...items].sort((a, b) => b.href.length - a.href.length).find((item) => pathname.startsWith(`${item.href}/`)) ?? fallback;
}

export function isActive(item: NavItem, pathname: string): boolean {
  return item.href === "/app" || item.href === "/guardian" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}
