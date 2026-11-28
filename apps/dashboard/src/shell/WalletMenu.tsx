"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { LogOutIcon, WalletIcon } from "lucide-react";
import { useState } from "react";

import { ContourGlyph } from "@/components/latch/ContourGlyph";
import { CopyButton } from "@/components/latch/CopyButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { shortAddress } from "@/domain/amount";
import { cn } from "@/lib/utils";

import { ConnectDialog } from "./ConnectDialog";
import { menuButtonClassName } from "./menu-styles";

/** The connected wallet, and only that. Roles are per vault and shown with the vault. */
export function WalletMenu() {
  const { publicKey, wallet, disconnect, connecting } = useWallet();
  const [open, setOpen] = useState(false);

  if (!publicKey) {
    return (
      <>
        <Button className="h-11 w-full gap-2 group-data-[collapsible=icon]:size-11 group-data-[collapsible=icon]:p-0" disabled={connecting} onClick={() => setOpen(true)}>
          <WalletIcon aria-hidden />
          <span className="group-data-[collapsible=icon]:hidden">{connecting ? "Connecting…" : "Connect wallet"}</span>
        </Button>
        <ConnectDialog open={open} onClose={() => setOpen(false)} />
      </>
    );
  }

  const address = publicKey.toBase58();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        className={cn(menuButtonClassName, "flex w-full items-center justify-start px-0! text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring")}
        aria-label={`Connected wallet ${shortAddress(address)}`}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
          {wallet ? (
            // eslint-disable-next-line @next/next/no-img-element -- wallet icons are data URIs from the extension
            <img src={wallet.adapter.icon} alt="" width={20} height={20} />
          ) : (
            <ContourGlyph seed={address} size={20} />
          )}
        </span>
        <span className="truncate text-sm group-data-[collapsible=icon]:hidden">{shortAddress(address)}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <p className="text-xs text-muted-foreground">Connected wallet{wallet ? ` · ${wallet.adapter.name}` : ""}</p>
          <div className="mt-1 flex items-center gap-1">
            <span className="truncate font-mono text-xs">{address}</span>
            <CopyButton value={address} label="Copy address" />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Connected doesn&apos;t mean protected. Only assets deposited in a vault are protected.</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void disconnect()}>
          <LogOutIcon className="size-4" />
          <span>Disconnect</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
