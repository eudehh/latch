"use client";

import { WalletReadyState, type WalletName } from "@solana/wallet-adapter-base";
import { useWallet } from "@solana/wallet-adapter-react";
import { ChevronRight, WalletIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { EmptyState } from "@/components/latch/EmptyState";
import { Modal } from "@/components/latch/Modal";
import { messageFor } from "@/queries/use-transaction";

/** Lists Wallet Standard wallets detected in this browser. Never installs or recommends one. */
export function ConnectDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { wallets, select, connect, wallet, connected, connecting } = useWallet();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<WalletName | null>(null);
  const available = wallets.filter((w) => w.readyState === WalletReadyState.Installed || w.readyState === WalletReadyState.Loadable);

  useEffect(() => {
    if (!pending || wallet?.adapter.name !== pending || connected || connecting) return;
    connect().catch((e: unknown) => setError(messageFor(e)));
  }, [pending, wallet, connected, connecting, connect]);

  useEffect(() => {
    if (connected && open) onClose();
  }, [connected, open, onClose]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Connect a wallet"
      description="Connecting lets Latch read your vaults and ask you to sign. It doesn't move or protect anything by itself."
    >
      {available.length === 0 ? (
        <EmptyState icon={WalletIcon} title="No wallet detected">
          Open this page in a browser with a Solana wallet extension (Phantom, Solflare, Backpack), then try again.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-2">
          {available.map((w) => {
            const isPending = pending === w.adapter.name && !error;
            return (
              <li key={w.adapter.name}>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 rounded-lg bg-muted px-3 py-3 text-left transition-colors hover:bg-lavender focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  aria-busy={isPending || undefined}
                  onClick={() => {
                    setError(null);
                    setPending(w.adapter.name);
                    select(w.adapter.name);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- wallet icons are data URIs from the extension */}
                  <img src={w.adapter.icon} alt="" width={28} height={28} className="rounded-md" />
                  <span className="flex-1 text-sm font-medium">{w.adapter.name}</span>
                  <span className="text-xs text-muted-foreground">{isPending ? "Approve in wallet…" : "Detected"}</span>
                  <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {error ? (
        <p className="text-sm text-emergency-ink" role="alert">
          {error}
        </p>
      ) : null}
    </Modal>
  );
}
