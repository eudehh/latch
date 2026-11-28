import type { Box } from "./iso";

export const WALLETS = [
  { name: "Phantom", mark: "phantom", box: { x: 3, y: 26, z: 18, w: 62, d: 3, h: 106 } },
  { name: "Solflare", mark: "solflare", box: { x: 73, y: 34, z: 18, w: 62, d: 3, h: 118 } },
  { name: "Backpack", mark: "backpack", box: { x: 143, y: 42, z: 18, w: 62, d: 3, h: 106 } },
] as const satisfies readonly { name: string; mark: string; box: Box }[];

export type Wallet = (typeof WALLETS)[number];
export type WalletMarkName = Wallet["mark"] | "solana";
export const CARD_SLIDE = 14;
