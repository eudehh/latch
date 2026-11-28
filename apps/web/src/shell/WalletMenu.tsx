import { useWallet } from "@solana/wallet-adapter-react";
import { ChevronDown, LogOut, Wallet } from "lucide-react";
import { useState } from "react";

import { shortAddress } from "@/domain/amount";
import { Button, CopyButton, Icon, WalletIdentity } from "@/ui";

import { ConnectDialog } from "./ConnectDialog";
import styles from "./WalletMenu.module.css";

/** The connected wallet, and only that. Roles (owner/guardian) are per vault and shown with the vault. */
export function WalletMenu() {
  const { publicKey, wallet, disconnect, connecting } = useWallet();
  const [open, setOpen] = useState(false);

  if (!publicKey) {
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)} loading={connecting} icon={<Icon as={Wallet} size={17} />}>
          Connect wallet
        </Button>
        <ConnectDialog open={open} onClose={() => setOpen(false)} />
      </>
    );
  }

  const address = publicKey.toBase58();
  return (
    <>
      <button type="button" className={styles.trigger} popoverTarget="wallet-menu" aria-label={`Connected wallet ${shortAddress(address)}`}>
        {wallet && <img src={wallet.adapter.icon} alt="" width={20} height={20} className={styles.icon} />}
        <span className={styles.short}>{shortAddress(address)}</span>
        <Icon as={ChevronDown} size={15} />
      </button>
      <div id="wallet-menu" popover="auto" className={styles.menu}>
        <p className={styles.caption}>Connected wallet</p>
        <div className={styles.row}>
          <WalletIdentity address={address} name={wallet?.adapter.name} copyable={false} />
          <CopyButton value={address} label="Copy address" />
        </div>
        <p className={styles.note}>Connected doesn't mean protected. Only assets deposited in a vault are protected.</p>
        <Button variant="ghost" size="sm" icon={<Icon as={LogOut} size={15} />} onClick={() => void disconnect()}>
          Disconnect
        </Button>
      </div>
    </>
  );
}
