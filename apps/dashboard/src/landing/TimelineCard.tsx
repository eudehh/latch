import { ArrowUpRight, Check, CircleX, Hourglass, KeyRound, LockKeyhole, PenLine, ShieldAlert, ShieldCheck, Snowflake, WalletMinimal, X } from "lucide-react";

import { amount, formatAmount } from "@/domain/amount";

import { AttackStep } from "./AttackStep";
import { SampleBadge } from "./SampleBadge";
import { ATTACK_DRAIN_MS, ATTACK_FREEZE_STEP, ATTACK_RESCUE_STEP, ATTACK_RING_CONSUMED, ATTACK_RING_LENGTH, ATTACK_STEP_MS, ATTACK_TOTAL_MS, ATTACK_TRANSFER_STEP, SAMPLE_ATTACK_BALANCE, SAMPLE_TOKEN } from "./sample-data";
import styles from "./TimelineCard.module.css";

const SEED_LEAK = { title: "Seed leaks", detail: "The attacker gets the owner key.", icon: KeyRound };
const TIMELINES = {
  without: [
    SEED_LEAK,
    { title: "Attacker signs a transfer", detail: "The stolen key authorizes the transfer.", icon: PenLine },
    { title: "Funds leave instantly", detail: "No delay. No chance to intervene.", icon: ArrowUpRight },
    { title: "Balance 0", detail: "Nothing remains in the wallet.", icon: WalletMinimal },
  ],
  with: [
    SEED_LEAK,
    { title: "Attacker requests a withdrawal", detail: "New address. Timelock required.", icon: ShieldAlert },
    { title: "Held by the timelock", detail: "Time for the guardian to intervene.", icon: Hourglass },
    { title: "Guardian freezes the vault", detail: "Pending requests stop.", icon: Snowflake },
    { title: "Rescued to the safe address", detail: "Pre-registered safe address only.", icon: ShieldCheck },
  ],
} as const;

export function TimelineCard({ protectedVault, elapsed, started }: { protectedVault: boolean; elapsed: number; started: boolean }) {
  const steps = protectedVault ? TIMELINES.with : TIMELINES.without;
  const stage = Math.floor(elapsed / ATTACK_STEP_MS);
  const finished = elapsed >= ATTACK_TOTAL_MS;
  const frozen = protectedVault && stage >= ATTACK_FREEZE_STEP;
  const rescued = protectedVault && stage >= ATTACK_RESCUE_STEP;
  const drainElapsed = Math.min(Math.max(elapsed - ATTACK_STEP_MS * ATTACK_TRANSFER_STEP, 0), ATTACK_DRAIN_MS);
  const balance = protectedVault ? SAMPLE_ATTACK_BALANCE : SAMPLE_ATTACK_BALANCE * BigInt(ATTACK_DRAIN_MS - drainElapsed) / BigInt(ATTACK_DRAIN_MS);
  const lost = !protectedVault && balance === 0n;
  const ringOffset = Math.min(Math.max((elapsed / ATTACK_STEP_MS - ATTACK_TRANSFER_STEP) * ATTACK_RING_CONSUMED, 0), ATTACK_RING_CONSUMED);
  const titleId = protectedVault ? "attack-with" : "attack-without";
  const VerdictIcon = protectedVault ? Check : X;
  const outcome = getOutcome(protectedVault, stage, lost);
  const OutcomeIcon = outcome.icon;
  const balanceLabel = protectedVault ? "Vault balance" : "Wallet balance";

  return (
    <article aria-labelledby={titleId} className={`${styles.card} ${protectedVault ? styles.protected : ""}`} data-lost={lost} data-rescued={rescued}>
      <div className={styles.heading}>
        <h3 id={titleId}><span className={styles.verdict}><VerdictIcon aria-hidden="true" /></span>{protectedVault ? "With Latch" : "Without Latch"}</h3>
        <SampleBadge />
      </div>
      <div className={styles.balance}>
        <span className={styles.balanceLabel}>{rescued ? "At the safe address" : balanceLabel}</span>
        <strong className={styles.amount}>{formatAmount(amount(balance, SAMPLE_TOKEN), { minFraction: 0 })}</strong>
        <span className={styles.balanceNote}>{protectedVault ? "Same starting balance. Protected in a vault." : "Same starting balance. Held in a wallet."}</span>
      </div>
      <ol className={styles.steps} role="list">
        {steps.map((step, index) => <AttackStep key={step.title} {...step} active={started && stage === index && !finished} reached={started && stage >= index} complete={stage > index || finished} railFilled={stage > index || finished} frozen={frozen && index === ATTACK_TRANSFER_STEP} ringOffset={protectedVault && index === ATTACK_TRANSFER_STEP ? ringOffset : undefined} ringLength={ATTACK_RING_LENGTH} />)}
      </ol>
      <div className={styles.outcome} data-final={lost || rescued}>
        <OutcomeIcon aria-hidden="true" />
        <div><strong>{outcome.title}</strong><span>{outcome.detail}</span></div>
      </div>
    </article>
  );
}

function getOutcome(protectedVault: boolean, stage: number, lost: boolean) {
  if (!protectedVault) return { icon: lost ? CircleX : ArrowUpRight, title: lost ? "Funds lost" : "No intervention window", detail: "The owner key alone can move everything." };
  if (stage >= ATTACK_RESCUE_STEP) return { icon: ShieldCheck, title: "Funds rescued", detail: "The attacker never received the funds." };
  if (stage >= ATTACK_FREEZE_STEP) return { icon: LockKeyhole, title: "Frozen · requests blocked", detail: "A stolen owner key cannot skip the rules." };
  if (stage === ATTACK_TRANSFER_STEP) return { icon: Hourglass, title: "Timelock running", detail: "A stolen owner key cannot skip the rules." };
  return { icon: ShieldCheck, title: "Time to stop the transfer", detail: "A stolen owner key cannot skip the rules." };
}
