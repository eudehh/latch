"use client";

import { useState } from "react";

import { FRONT, SIDE, TOP, type Box } from "./iso";
import { IsoBox } from "./IsoBox";
import { IsoPlate } from "./IsoPlate";
import { IsoPress } from "./IsoPress";
import styles from "./Iso.module.css";

const BASE: Box = { x: 8, y: 4, z: 0, w: 196, d: 126, h: 8 };
const BODY: Box = { x: 16, y: 12, z: 8, w: 180, d: 110, h: 106 };
const ACTIONS = [
  { key: "trusted", label: "TRUSTED", accessible: "Try trusted destination", display: "SENT", detail: "trusted · within daily limit", readout: "trusted · sent", x: 24 },
  { key: "new", label: "NEW ADDR", accessible: "Try new address", display: "HELD", detail: "timelock running", readout: "new addr · held", x: 82 },
  { key: "cap", label: "OVER CAP", accessible: "Try over instant limit", display: "REJECTED", detail: "over the instant limit", readout: "over cap · rejected", x: 140 },
] as const;
const ROUTES = ACTIONS.map((action) => ({ ...action, box: { x: action.x, y: 82, z: 114, w: 50, d: 28, h: 8 } }));
const SCENE = [BASE, BODY, ...ROUTES.map(({ box }) => box)];
const IDLE = { key: "idle", display: "READY", detail: "choose a route", readout: "idle" };
const VENTS = [18, 28, 38, 48, 58, 68, 78];

export function VaultFigure() {
  const [state, setState] = useState<{ key: string; display: string; detail: string; readout: string }>(IDLE);
  return (
    <IsoPlate number={1} name="VAULT" label="Vault" instruction="Try a route" readout={state.readout} boxes={SCENE}>
      <IsoBox box={BASE} />
      <IsoBox box={BODY} radius={4} />
      <g transform={SIDE(196, 122, 114)}>
        {VENTS.map((y) => <path key={y} className={styles.detail} d={`M18 ${y}H88`} />)}
      </g>
      <g transform={FRONT(16, 122, 114)}>
        <rect className={styles.detail} x="7" y="7" width="166" height="92" rx="3" />
        <rect className={styles.glass} x="15" y="14" width="150" height="44" rx="3" />
        <text className={styles.display} x="23" y="35">{state.display}</text>
        <text className={styles.small} x="23" y="48">{state.detail}</text>
        <circle className={styles.face} cx="42" cy="78" r="13" />
        <circle className={styles.detail} cx="42" cy="78" r="8" />
        <path className={styles.detail} d="M42 66v8m-18 4h5m26 0h5m-18 8v5M144 69v18m7-18v18" />
        <text className={styles.micro} x="64" y="81">{state.key === "cap" ? "SpendingLimitExceeded" : "POLICY ENFORCED"}</text>
      </g>
      {ROUTES.map((action) => (
        <IsoPress key={action.key} label={action.accessible} selected={state.key === action.key} onPress={() => setState(action)}>
          <IsoBox box={action.box} />
          <g transform={TOP(action.x, 82, 122)}><text className={styles.label} x="25" y="17">{action.label}</text></g>
        </IsoPress>
      ))}
    </IsoPlate>
  );
}
