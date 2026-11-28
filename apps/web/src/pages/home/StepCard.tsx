import { Surface } from "@/ui";

import { StepIllustration, type IllustrationKind } from "./StepIllustration";
import styles from "./StepCard.module.css";

interface StepCardProps {
  step: string;
  title: string;
  description: string;
  kind: IllustrationKind;
}

export function StepCard({ step, title, description, kind }: StepCardProps) {
  return (
    <Surface as="li" className={styles.card} padded={false}>
      <span className={styles.step}>{step}</span>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
      <StepIllustration kind={kind} />
    </Surface>
  );
}
