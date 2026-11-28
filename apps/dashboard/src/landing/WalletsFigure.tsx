"use client";

import { useState } from "react";

import { FRONT, TOP, type Box } from "./iso";
import { IsoBox } from "./IsoBox";
import { IsoPlate } from "./IsoPlate";
import { WalletCard } from "./WalletCard";
import { WalletMark } from "./WalletMark";
import { CARD_SLIDE, WALLETS, type Wallet } from "./wallets";
import styles from "./Iso.module.css";
import walletStyles from "./WalletsFigure.module.css";

const BODY: Box = { x: 0, y: 20, z: 0, w: 208, d: 102, h: 32 };
const FLAP: Box = { x: 0, y: 0, z: 0, w: 208, d: 20, h: 66 };
const SCENE = [BODY, FLAP, ...WALLETS.flatMap(({ box }) => [box, { ...box, z: box.z + CARD_SLIDE }])];

export function WalletsFigure() {
  const [state, setState] = useState<Wallet>(WALLETS[1]);
  return (
    <IsoPlate number={3} name="WALLETS" label="Wallets" instruction="Choose owner" readout={`${state.mark} · same rules`}
      boxes={SCENE} caption="Works with any Solana wallet">
      <IsoBox box={FLAP} radius={4} />
      <g transform={FRONT(0, 20, 66)}>
        <rect className={`${styles.detail} ${walletStyles.stitch}`} x="7" y="7" width="194" height="50" rx="3" />
      </g>
      {WALLETS.map((wallet) => <WalletCard key={wallet.mark} wallet={wallet} selected={state.mark === wallet.mark} onSelect={() => setState(wallet)} />)}
      <IsoBox box={BODY} radius={4} />
      <g transform={TOP(0, 20, 32)}>
        <rect className={`${styles.detail} ${walletStyles.stitch}`} x="8" y="8" width="192" height="86" rx="3" />
        <path className={styles.detail} d="M13 16h182M13 22h182" />
      </g>
      <g transform={FRONT(0, 122, 32)}>
        <rect className={`${styles.detail} ${walletStyles.stitch}`} x="5" y="4" width="198" height="24" rx="2" />
        <WalletMark name="solana" x={16} y={8} width={28} height={16} />
        <text className={styles.small} x="57" y="14">OWNER · {state.name.toUpperCase()}</text>
        <text className={styles.micro} x="57" y="24">same rules on-chain</text>
      </g>
    </IsoPlate>
  );
}
