"use client";

import { FRONT } from "./iso";
import { IsoBox } from "./IsoBox";
import { IsoPress } from "./IsoPress";
import { WalletMark } from "./WalletMark";
import type { Wallet } from "./wallets";
import styles from "./Iso.module.css";
import cardStyles from "./WalletCard.module.css";

export function WalletCard({ wallet, selected, onSelect }: { wallet: Wallet; selected: boolean; onSelect: () => void }) {
  const { box } = wallet;
  return (
    <IsoPress label={`Select ${wallet.name} owner`} selected={selected} onPress={onSelect}
      className={`${cardStyles.card} ${selected ? cardStyles.connected : ""}`}>
      <IsoBox box={box} radius={4} />
      <g transform={FRONT(box.x, box.y + box.d, box.z + box.h)}>
        <rect className={styles.detail} x="5" y="5" width="52" height="92" rx="3" />
        <WalletMark name={wallet.mark} x={15} y={15} width={32} height={32} />
        <text className={styles.label} x="31" y="64">{wallet.name.toUpperCase()}</text>
        <path className={styles.detail} d="M17 78h28m-28 6h18" />
      </g>
    </IsoPress>
  );
}
