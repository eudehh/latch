"use client";

import { useId } from "react";

import { Field } from "@/components/latch/Field";
import { StatusPill } from "@/components/latch/StatusPill";
import type { VaultModel } from "@/contracts/models";
import { amount, formatAmount, formatDuration, parseAmount, shortAddress } from "@/domain/amount";
import { remainingInstantLimit, withdrawalPath } from "@/domain/withdrawal";
import { labelsStore } from "@/state/app-state";
import { useStore } from "@/state/store";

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
  const path = raw !== null && raw > 0n && destination.trim() ? withdrawalPath(vault, destination.trim(), raw, now) : null;
  const remaining = formatAmount(amount(remainingInstantLimit(vault, now), vault.policy.dailyLimit));

  return (
    <div className="flex min-w-0 flex-col gap-4 [&_input]:scroll-my-6">
      <Field
        label="Destination wallet"
        value={destination}
        onChange={(event) => onDestination(event.target.value)}
        list={listId}
        placeholder="A trusted destination or any wallet address"
        autoComplete="off"
        spellCheck={false}
        disabled={busy}
        hint="The program verifies the destination token account's mint and authority."
      />
      <datalist id={listId}>
        {vault.trusted.map((address) => (
          <option key={address} value={address}>
            {labels[address] ?? `Trusted · ${shortAddress(address)}`}
          </option>
        ))}
      </datalist>
      <Field
        label="Amount"
        value={input}
        onChange={(event) => onInput(event.target.value)}
        inputMode="decimal"
        placeholder="0.00"
        suffix={vault.policy.dailyLimit.symbol}
        disabled={busy}
        hint={`Instant limit remaining: ${remaining}, based on recorded spending.`}
      />
      {reason ? <p className="text-sm text-muted-foreground">{reason}</p> : null}
      <div role="status" className="flex flex-col gap-2 rounded-lg bg-muted p-3 text-sm">
        {path ? (
          <>
            <StatusPill tone={path.kind === "instant" ? "protected" : "pending"}>{path.kind === "instant" ? "Instant" : "Delayed"}</StatusPill>
            {path.kind === "instant" ? (
              <p>Trusted destination, within the remaining limit. Tokens move when this transaction confirms.</p>
            ) : (
              <>
                <p>
                  {formatDuration(path.delaySeconds)} timelock{path.approvalRequired ? "; guardian approval required" : "; anyone can execute once unlocked"}.
                </p>
                <p className="text-muted-foreground">
                  {path.trusted ? "This amount exceeds the remaining instant limit." : "This destination is not trusted."} No tokens move until the delayed request
                  executes.
                </p>
              </>
            )}
          </>
        ) : (
          <p className="text-muted-foreground">Enter a destination and amount to preview the withdrawal path.</p>
        )}
      </div>
    </div>
  );
}
