"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAppHref } from "@/components/latch/use-app-href";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";

import { menuButtonClassName } from "./menu-styles";
import { isActive, type NavItem } from "./nav";
import { SidebarNavBadge } from "./SidebarNavBadge";

export function SidebarNavItem({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const href = useAppHref(item.href);
  const { isMobile, setOpenMobile } = useSidebar();
  const active = isActive(item, pathname);

  return (
    <SidebarMenuButton asChild tooltip={item.name} className={menuButtonClassName}>
      <Link href={href} aria-current={active ? "page" : undefined} onClick={() => (isMobile ? setOpenMobile(false) : undefined)}>
        <item.icon />
        <span>{item.name}</span>
        {item.badge ? <SidebarNavBadge kind={item.badge} /> : null}
      </Link>
    </SidebarMenuButton>
  );
}
