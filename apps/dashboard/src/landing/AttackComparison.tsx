"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { LandingSection } from "./LandingSection";
import { SectionHeading } from "./SectionHeading";
import { TimelineCard } from "./TimelineCard";
import { ATTACK_CYCLE_MS, ATTACK_REDUCED_MOTION_QUERY, ATTACK_REVEAL_THRESHOLD, ATTACK_TICK_MS, ATTACK_TOTAL_MS } from "./sample-data";
import styles from "./AttackComparison.module.css";

function subscribeToMotion(onChange: () => void) {
  if (typeof window.matchMedia === "undefined") return () => undefined;
  const query = window.matchMedia(ATTACK_REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function AttackComparison() {
  const element = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const reducedMotion = useSyncExternalStore(subscribeToMotion, () => typeof window.matchMedia === "undefined" || window.matchMedia(ATTACK_REDUCED_MOTION_QUERY).matches, () => false);
  const time = reducedMotion ? ATTACK_TOTAL_MS : Math.min(elapsed, ATTACK_TOTAL_MS);

  useEffect(() => {
    const target = element.current;
    if (!target || reducedMotion) return;
    if (typeof IntersectionObserver === "undefined") {
      const fallback = window.setTimeout(() => setStarted(true), 0);
      return () => window.clearTimeout(fallback);
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setStarted(true);
      observer.disconnect();
    }, { threshold: ATTACK_REVEAL_THRESHOLD });
    observer.observe(target);
    return () => observer.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (!started || reducedMotion) return;
    const timer = window.setInterval(() => {
      setElapsed((previous) => (previous + ATTACK_TICK_MS) % ATTACK_CYCLE_MS);
    }, ATTACK_TICK_MS);
    return () => window.clearInterval(timer);
  }, [started, reducedMotion]);

  return (
    <LandingSection id="how" titleId="how-title" tone="tint">
      <SectionHeading id="how-title" eyebrow="The attack" title="Same stolen key. Different ending." lede="An attacker has the owner key. Follow the same attempted theft, with and without assets deposited in a Latch vault." />
      <div ref={element} className={styles.comparison}>
        <div className={styles.cards}>
          <TimelineCard protectedVault={false} elapsed={time} started={started || reducedMotion} />
          <TimelineCard protectedVault elapsed={time} started={started || reducedMotion} />
        </div>
      </div>
    </LandingSection>
  );
}
