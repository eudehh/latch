import { useEffect, useRef, useState } from "react";

import { LandingSection } from "./LandingSection";
import { SectionHeading } from "./SectionHeading";
import { TimelineCard } from "./TimelineCard";
import styles from "./AttackComparison.module.css";

const REVEAL_THRESHOLD = 0.2;

export function AttackComparison() {
  const element = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const target = element.current;
    if (!target || typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setRevealed(true);
      observer.disconnect();
    }, { threshold: REVEAL_THRESHOLD });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <LandingSection id="how" titleId="how-title" tone="tint">
      <SectionHeading id="how-title" eyebrow="The attack" title={<>Same stolen key.<br /> Different ending.</>} lede="Transaction scanners warn you before you sign. Once your seed leaks, the attacker signs instead of you, and there is nothing left to warn. Latch still stands in the way." />
      <div ref={element} className={styles.bento} data-revealed={revealed}>
        <TimelineCard protectedVault={false} />
        <TimelineCard protectedVault />
      </div>
    </LandingSection>
  );
}
