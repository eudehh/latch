import type { WalletMarkName } from "./wallets";

export function WalletMark({ name, x, y, width, height }: { name: WalletMarkName; x: number; y: number; width: number; height: number }) {
  return <image href={`/landing/wallets/${name}.svg`} x={x} y={y} width={width} height={height} preserveAspectRatio="xMidYMid meet" aria-hidden="true" />;
}
