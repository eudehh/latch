import { useId } from "react";

import type { VaultModel } from "@/contracts/models";
import { amount, formatAmount, formatDuration, parseAmount, shortAddress } from "@/domain/amount";
import { remainingInstantLimit, withdrawalPath } from "@/domain/withdrawal";
import { labelsStore } from "@/state/app-state";
import { useStore } from "@/state/store";
import { Field, StatusPill, Surface } from "@/ui";

import styles from "./WithdrawFields.module.css";

interface WithdrawFieldsProps {
  vault: VaultModel;
  destination: string;
  onDestination: (value: string) => void;
  input: string;
  onInput: (value: string) => void;
  busy: boolean;
  now: number;
  reason?: string;
}

export function WithdrawFields({ vault, destination, onDestination, input, onInput, busy, now, reason }: WithdrawFieldsProps) {
  const listId = useId();
  const labels = useStore(labelsStore);
  const raw = parseAmount(input, vault.policy.dailyLimit.decimals);
  const path = raw !== null && raw > 0n && destination.trim()
    ? withdrawalPath(vault, destination.trim(), raw, now) : null;
  const remaining = formatAmount(amount(remainingInstantLimit(vault, now), vault.policy.dailyLimit));

  return (
    <div className={styles.fields}>
      <Field label="Destination wallet" value={destination} onChange={(event) => onDestination(event.target.value)}
        list={listId} placeholder="Choose a trusted destination or paste any wallet address" autoComplete="off" disabled={busy}
        hint="The wallet's token account for this mint must already exist. The program verifies its mint and authority." />
      <datalist id={listId}>
        {vault.trusted.map((address) => <option key={address} value={address}>{labels[address] ?? `Trusted · ${shortAddress(address)}`}</option>)}
      </datalist>
      <Field label="Amount" value={input} onChange={(event) => onInput(event.target.value)} inputMode="decimal" placeholder="0.00"
        suffix={vault.policy.dailyLimit.symbol} disabled={busy} hint={`Instant limit remaining: ${remaining}, based on recorded spending.`} />
      {reason && <p className={styles.reason}>{reason}</p>}
      <Surface level={2} className={styles.preview} role="status">
        {path ? <>
          <StatusPill tone={path.kind === "instant" ? "protected" : "pending"}>{path.kind === "instant" ? "Instant" : "Delayed"}</StatusPill>
          {path.kind === "instant"
            ? <p>Trusted destination, within the remaining limit. Tokens move when this transaction confirms.</p>
            : <>
              <p>{formatDuration(path.delaySeconds)} timelock{path.approvalRequired ? "; guardian approval required" : "; anyone can execute once unlocked"}.</p>
              <p>{path.trusted ? "This amount exceeds the remaining instant limit." : "This destination is not trusted."} No tokens move until the delayed request executes.</p>
            </>}
        </> : <p>Enter a destination and amount to preview the withdrawal path.</p>}
      </Surface>
    </div>
  );
}
