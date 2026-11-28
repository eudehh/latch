import { FRONT, SIDE, TOP, type Box } from "./iso";
import styles from "./Iso.module.css";

export function IsoBox({ box: { x, y, z, w, d, h }, radius = 2 }: { box: Box; radius?: number }) {
  const sideRadius = Math.min(radius, h / 4);
  return <>
    <g transform={SIDE(x + w, y + d, z + h)}><rect className={styles.face} width={d} height={h} rx={sideRadius} /></g>
    <g transform={FRONT(x, y + d, z + h)}><rect className={styles.face} width={w} height={h} rx={sideRadius} /></g>
    <g transform={TOP(x, y, z + h)}><rect className={`${styles.face} ${styles.top}`} width={w} height={d} rx={radius} /></g>
  </>;
}
