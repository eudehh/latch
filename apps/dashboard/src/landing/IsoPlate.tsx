import type { ReactNode } from "react";

import { frame, type Box } from "./iso";
import styles from "./IsoPlate.module.css";

type Props = {
  number: number;
  name: string;
  label: string;
  instruction: string;
  readout: string;
  boxes: readonly Box[];
  children: ReactNode;
  caption?: string;
};

export function IsoPlate({ number, name, label, instruction, readout, boxes, children, caption }: Props) {
  return (
    <figure className={styles.plate} aria-label={`${label} interactive illustration`}>
      <div className={styles.row}><span className={styles.number}>Fig {number}</span><span>{name}</span></div>
      <svg className={styles.drawing} viewBox={frame(boxes)} role="group" aria-label={`${label}: ${instruction}. Use Tab, then Enter or Space.`}>
        {children}
      </svg>
      <figcaption className={styles.caption}>
        <div className={styles.row}><span>{instruction}</span><span className={styles.readout} aria-live="polite" aria-atomic="true">{readout}</span></div>
        {caption && <span className={styles.walletCaption}>{caption}</span>}
      </figcaption>
    </figure>
  );
}
