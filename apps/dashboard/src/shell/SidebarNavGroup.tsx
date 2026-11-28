"use client";

import { ChevronRight } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuItem } from "@/components/ui/sidebar";

import { groupLabelClassName } from "./menu-styles";
import type { NavGroup } from "./nav";
import { SidebarNavItem } from "./SidebarNavItem";

function Items({ group }: { group: NavGroup }) {
  return (
    <SidebarGroupContent>
      <SidebarMenu className="gap-0">
        {group.items.map((item) => (
          <SidebarMenuItem key={item.href}>
            <SidebarNavItem item={item} />
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroupContent>
  );
}

export function SidebarNavGroup({ group }: { group: NavGroup }) {
  if (!group.collapsible) {
    return (
      <SidebarGroup className="gap-1 p-0">
        <SidebarGroupLabel className={groupLabelClassName}>{group.label}</SidebarGroupLabel>
        <Items group={group} />
      </SidebarGroup>
    );
  }
  return (
    <Collapsible defaultOpen className="group/collapsible">
      <SidebarGroup className="gap-1 p-0">
        <SidebarGroupLabel asChild className={groupLabelClassName}>
          <CollapsibleTrigger className="flex w-full items-center justify-between rounded-md transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <span>{group.label}</span>
            <ChevronRight className="ml-auto size-4 transition-transform group-data-[state=open]/collapsible:rotate-90" />
          </CollapsibleTrigger>
        </SidebarGroupLabel>
        <CollapsibleContent>
          <Items group={group} />
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  );
}
