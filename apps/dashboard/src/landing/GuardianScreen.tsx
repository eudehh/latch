import { Check, LockKeyhole, MoveUpRight } from "lucide-react";

import { formatAmount } from "@/domain/amount";

import type { GuardianTab } from "./guardian-tabs";
import { SAMPLE_REQUEST_AMOUNT, SAMPLE_DESTINATION, SAMPLE_TOKEN } from "./sample-data";
import styles from "./GuardianScreen.module.css";

export function GuardianScreen({ kind }: { kind: GuardianTab }) {
  if (kind === "approve") return (
    <div className={styles.screen}>
      <span className={styles.eyebrow}>PENDING REQUEST</span><h3>Review withdrawal</h3>
      <div className={styles.amount}>{formatAmount({ raw: SAMPLE_REQUEST_AMOUNT, ...SAMPLE_TOKEN }, { minFraction: 0, withSymbol: false })} <span>{SAMPLE_TOKEN.symbol}</span></div>
      <div className={styles.detail}><span>Destination</span><strong>{SAMPLE_DESTINATION} ↗</strong><small>New destination</small></div>
      <div className={styles.wait}><LockKeyhole size={16} aria-hidden="true" />Timelock still applies</div>
      <div className={styles.actions}><span className={styles.primary}><Check size={16} aria-hidden="true" />Approve</span><span className={styles.secondary}>Cancel</span></div>
    </div>
  );
  if (kind === "freeze") return (
    <div className={styles.screen}>
      <span className={styles.eyebrow}>VAULT STATUS</span><h3>Take a pause.</h3>
      <div className={styles.status}><span aria-hidden="true">✓</span> Active vault</div>
      <div className={styles.freezeIcon}><LockKeyhole size={62} strokeWidth={1} aria-hidden="true" /></div>
      <span className={styles.primary}><LockKeyhole size={18} aria-hidden="true" />Freeze vault</span>
      <p className={styles.explanation}>Pending requests stop</p>
    </div>
  );
  return (
    <div className={styles.screen}>
      <span className={styles.eyebrow}>EMERGENCY RECOVERY</span><h3>A safe way home.</h3>
      <div className={styles.route}><LockKeyhole size={22} aria-hidden="true" /><div><strong>Frozen vault</strong><span>Your protected funds</span></div></div>
      <div className={styles.arrow} aria-hidden="true">↓</div>
      <div className={styles.route}><MoveUpRight size={22} aria-hidden="true" /><div><strong>Safe address</strong><span>Pre-registered safe address</span></div></div>
      <span className={styles.primary}>Rescue to safe address<MoveUpRight size={18} aria-hidden="true" /></span>
    </div>
  );
}
