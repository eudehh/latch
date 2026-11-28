import { cn } from "@/lib/utils";

export const menuButtonClassName = cn(
  "h-12.5 gap-2.5 rounded-lg bg-transparent py-2.5 pl-3 pr-2 text-base font-normal text-muted-foreground transition-colors",
  "hover:!bg-transparent hover:text-foreground active:!bg-transparent",
  "aria-[current=page]:!bg-sidebar-accent aria-[current=page]:font-medium aria-[current=page]:text-foreground",
  "data-open:!bg-transparent data-open:hover:!bg-transparent data-open:text-foreground data-active:!bg-transparent",
  "[&_svg]:size-5! [&_svg]:shrink-0",
  "group-data-[collapsible=icon]:size-12.5! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:[&>span]:hidden",
);

export const groupLabelClassName = "h-auto px-0 py-1 text-[1.0625rem] font-normal text-muted-foreground transition-colors";
