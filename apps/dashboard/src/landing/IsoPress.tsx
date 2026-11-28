"use client";

import { useState, type ReactNode } from "react";

import styles from "./Iso.module.css";

type Props = {
  label: string;
  children: ReactNode;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  describedBy?: string;
  className?: string;
};

export function IsoPress({ label, children, onPress, selected, disabled = false, describedBy, className = "" }: Props) {
  const [down, setDown] = useState(false);
  function activate() {
    if (disabled) return;
    onPress();
  }
  return (
    <g role="button" tabIndex={0} aria-label={label} aria-pressed={selected} aria-disabled={disabled}
      aria-describedby={describedBy}
      className={`${styles.press} ${down ? styles.down : ""} ${selected ? styles.selected : ""} ${className}`}
      onClick={activate}
      onPointerDown={() => { if (!disabled) setDown(true); }}
      onPointerUp={() => setDown(false)} onPointerLeave={() => setDown(false)} onPointerCancel={() => setDown(false)}
      onBlur={() => setDown(false)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        if (event.repeat || disabled) return;
        setDown(true);
        activate();
      }}
      onKeyUp={(event) => { if (event.key === "Enter" || event.key === " ") setDown(false); }}
    >{children}</g>
  );
}
