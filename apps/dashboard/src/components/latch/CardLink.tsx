"use client";

import Link from "next/link";

import { useAppHref } from "./use-app-href";
import { ArrowUpRightIcon } from "./icons";

export function CardLink({ href, children }: { href: string; children: string }) {
  const to = useAppHref(href);
  return (
    <Link href={to} className="flex items-center gap-2 rounded-md px-1 py-0.5 transition-colors hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
      <span>{children}</span>
      <ArrowUpRightIcon className="size-4.5" />
    </Link>
  );
}
