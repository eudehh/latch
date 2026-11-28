"use client";

import { useId, useState } from "react";

import { FRONT, TOP, type Box } from "./iso";
import { IsoBox } from "./IsoBox";
import { IsoPlate } from "./IsoPlate";
import { IsoPress } from "./IsoPress";
import styles from "./Iso.module.css";

const BASE: Box = { x: 0, y: 0, z: 0, w: 196, d: 116, h: 10 };
const PHONE: Box = { x: 28, y: 16, z: 10, w: 140, d: 22, h: 164 };
const KEYS = [
  { box: { x: 22, y: 72, z: 10, w: 70, d: 32, h: 9 }, label: "APPROVE", accessible: "Approve request", state: "approved" },
  { box: { x: 104, y: 72, z: 10, w: 70, d: 32, h: 9 }, label: "FREEZE", accessible: "Freeze vault", state: "frozen" },
] as const;
const SCENE = [BASE, PHONE, ...KEYS.map(({ box }) => box)];
const SCREENS = {
  pending: { title: "PENDING", detail: "strict mode · approval needed", foot: "timelock running" },
  approved: { title: "APPROVED", detail: "strict mode · guardian signed", foot: "still subject to timelock" },
  frozen: { title: "VAULT FROZEN", detail: "pending requests stop", foot: "requests invalidated" },
} as const;

export function GuardianFigure() {
  const [state, setState] = useState<keyof typeof SCREENS>("pending");
  const reasonId = useId();
  const screen = SCREENS[state];
  const reason = state === "frozen" ? "Vault frozen; pending requests are invalidated." : "Request already approved; the timelock still applies.";
  return (
    <IsoPlate number={2} name="GUARDIAN" label="Guardian" instruction="Review request" readout={state} boxes={SCENE}>
      <IsoBox box={BASE} />
      <IsoBox box={PHONE} radius={7} />
      <g transform={FRONT(28, 38, 174)}>
        <rect className={styles.glass} x="8" y="9" width="124" height="146" rx="5" />
        <path className={styles.detail} d="M55 17h30M19 91h102M19 130h102" />
        <text className={styles.micro} x="18" y="39">WITHDRAWAL REQUEST</text>
        <text className={styles.small} x="18" y="59">TO</text>
        <text className={styles.small} x="18" y="74">NEW ADDRESS</text>
        <text className={styles.display} x="18" y="112">{screen.title}</text>
        <text className={styles.micro} x="18" y="125">{screen.detail}</text>
        <text className={styles.micro} x="18" y="145">{screen.foot}</text>
      </g>
      {KEYS.map(({ box, label, accessible, state: next }) => (
        <IsoPress key={next} label={accessible} selected={state === next}
          disabled={next === "approved" && state !== "pending"} describedBy={next === "approved" && state !== "pending" ? reasonId : undefined}
          onPress={() => setState(next)}>
          <IsoBox box={box} />
          <g transform={TOP(box.x, box.y, box.z + box.h)}><text className={styles.label} x="35" y="20">{label}</text></g>
        </IsoPress>
      ))}
      <desc id={reasonId}>{reason}</desc>
    </IsoPlate>
  );
}
