import { SampleBadge } from "@/ui";

import styles from "./TimelineCard.module.css";

const TIMELINES = {
  without: ["Seed leaks", "Attacker signs", "Balance 0"],
  with: ["Seed leaks", "Attacker tries", "Held by timelock", "Guardian freezes", "Rescued to safe address"],
} as const;

export function TimelineCard({ protectedVault }: { protectedVault: boolean }) {
  const steps = protectedVault ? TIMELINES.with : TIMELINES.without;
  return (
    <article className={`${styles.card} ${protectedVault ? styles.protected : ""}`}>
      <div className={styles.heading}><h3>{protectedVault ? "With Latch" : "Without Latch"}</h3><SampleBadge /></div>
      <ol className={styles.steps}>
        {steps.map((step, index) => <li key={step} className={styles.step}>
          <span className={styles.node} aria-hidden="true">{index === steps.length - 1 ? (protectedVault ? "✓" : "✕") : "·"}</span>
          <span>{step}</span>
        </li>)}
      </ol>
    </article>
  );
}
