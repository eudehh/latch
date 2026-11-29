"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import { GuardianPhone } from "./GuardianPhone";
import { GUARDIAN_TABS, DEFAULT_GUARDIAN_TAB, type GuardianTab } from "./guardian-tabs";
import { LandingSection } from "./LandingSection";
import { SectionHeading } from "./SectionHeading";
import styles from "./GuardianSection.module.css";

export function GuardianSection() {
  const [active, setActive] = useState<GuardianTab>(DEFAULT_GUARDIAN_TAB);
  const buttons = useRef(new Map<GuardianTab, HTMLButtonElement>());

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = GUARDIAN_TABS.length - 1;
    const destinations: Record<string, number> = {
      ArrowDown: (index + 1) % GUARDIAN_TABS.length,
      ArrowUp: (index + last) % GUARDIAN_TABS.length, Home: 0, End: last,
    };
    const destination = destinations[event.key];
    if (destination === undefined) return;
    const next = GUARDIAN_TABS[destination];
    if (!next) throw new Error("Invalid guardian tab index.");
    event.preventDefault();
    setActive(next.id);
    buttons.current.get(next.id)?.focus();
  }

  return (
    <LandingSection id="guardian" titleId="guardian-title">
      <div className={styles.container}>
        <div className={styles.grid} aria-hidden="true" />
        <div className={styles.intro}><SectionHeading id="guardian-title" eyebrow="The guardian" title="Your second key. Your final say." lede="A separate key on a second device. It never holds your seed, and it is the only key that can unfreeze or rescue." /></div>
        <div className={styles.tabs} role="tablist" aria-label="Guardian actions" aria-orientation="vertical">
          {GUARDIAN_TABS.map((item, index) => (
            <div key={item.id} className={styles.tabCard} data-active={active === item.id}>
              <button className={styles.tab} role="tab" id={`guardian-tab-${item.id}`} aria-selected={active === item.id}
                aria-controls={`guardian-panel-${item.id}`} tabIndex={active === item.id ? 0 : -1}
                ref={(node) => { if (node) buttons.current.set(item.id, node); else buttons.current.delete(item.id); }}
                onClick={() => setActive(item.id)} onKeyDown={(event) => navigate(event, index)}>
                <item.icon className={styles.tabIcon} aria-hidden="true" strokeWidth={1.4} /><span className={styles.tabTitle}>{item.title}</span>
              </button>
              <div className={styles.tabDetails} hidden={active !== item.id}><p>{item.description}</p></div>
            </div>
          ))}
        </div>
        <p className={styles.note}>Works on any second device today · Android preview app, not yet tested on a Seeker</p>
        <GuardianPhone active={active} />
        <div className={styles.fade} aria-hidden="true" />
      </div>
    </LandingSection>
  );
}
