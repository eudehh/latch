import { WalletReadyState, type WalletName } from "@solana/wallet-adapter-base";
import { useWallet } from "@solana/wallet-adapter-react";
import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";

import { messageFor } from "@/queries/use-transaction";
import { Dialog, EmptyState, Icon } from "@/ui";

import styles from "./ConnectDialog.module.css";

/** Lists Wallet Standard wallets detected in this browser. Never installs or recommends one. */
export function ConnectDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { wallets, select, connect, wallet, connected, connecting } = useWallet();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<WalletName | null>(null);
  const available = wallets.filter((w) => w.readyState === WalletReadyState.Installed || w.readyState === WalletReadyState.Loadable);

  // After selecting, connect once the adapter is the active one.
  useEffect(() => {
    if (!pending || wallet?.adapter.name !== pending || connected || connecting) return;
    connect().catch((e: unknown) => setError(messageFor(e)));
  }, [pending, wallet, connected, connecting, connect]);

  useEffect(() => {
    if (connected && open) {
      setPending(null);
      onClose();
    }
  }, [connected, open, onClose]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Connect a wallet"
      description="Connecting lets Latch read your vaults and ask you to sign. It doesn't move or protect anything by itself."
    >
      {available.length === 0 ? (
        <EmptyState title="No wallet detected" seed="no-wallet">
          Open this page in a browser with a Solana wallet extension (Phantom, Solflare, Backpack), then try again.
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {available.map((w) => {
            const isPending = pending === w.adapter.name && !error;
            return (
              <li key={w.adapter.name}>
                <button
                  type="button"
                  className={styles.option}
                  aria-busy={isPending || undefined}
                  onClick={() => {
                    setError(null);
                    setPending(w.adapter.name);
                    select(w.adapter.name);
                  }}
                >
                  <img src={w.adapter.icon} alt="" width={28} height={28} className={styles.icon} />
                  <span className={styles.name}>{w.adapter.name}</span>
                  <span className={styles.meta}>{isPending ? "Approve in wallet…" : "Detected"}</span>
                  <Icon as={ChevronRight} size={16} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </Dialog>
  );
}
