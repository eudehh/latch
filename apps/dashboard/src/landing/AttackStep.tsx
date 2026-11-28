import { LockKeyhole, type LucideIcon } from "lucide-react";

import styles from "./AttackStep.module.css";

type AttackStepProps = {
  title: string;
  detail: string;
  icon: LucideIcon;
  active: boolean;
  reached: boolean;
  complete: boolean;
  railFilled: boolean;
  frozen: boolean;
  ringOffset?: number;
  ringLength: number;
};

export function AttackStep({ title, detail, icon: Icon, active, reached, complete, railFilled, frozen, ringOffset, ringLength }: AttackStepProps) {
  const Glyph = frozen ? LockKeyhole : Icon;
  return (
    <li className={styles.step} data-active={active} data-reached={reached} data-complete={complete} data-filled={railFilled} data-frozen={frozen} aria-current={active ? "step" : undefined}>
      <span className={styles.chip} aria-hidden="true">
        <Glyph />
        {ringOffset !== undefined && <svg className={styles.ring} viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" pathLength={ringLength} strokeDasharray={ringLength} strokeDashoffset={ringOffset} /></svg>}
      </span>
      <div className={styles.copy}><strong>{title}</strong><span>{detail}</span></div>
    </li>
  );
}
