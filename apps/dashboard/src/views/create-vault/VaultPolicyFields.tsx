"use client";

import { useId } from "react";

import { Field } from "@/components/latch/Field";
import { VAULT_DELAYS, type VaultFormErrors, type VaultFormInput } from "@/domain/vault-form";

import { ModeChoice } from "./ModeChoice";

export interface VaultPolicyFieldsProps {
  input: VaultFormInput;
  onChange: (patch: Partial<VaultFormInput>) => void;
  errors: VaultFormErrors;
  symbol: string;
}

export function VaultPolicyFields({ input, onChange, errors, symbol }: VaultPolicyFieldsProps) {
  const delayId = useId();
  const modeId = useId();
  return (
    <section className="flex flex-col gap-4" aria-label="Withdrawal policy">
      <Field
        label={`Daily instant limit (${symbol})`}
        inputMode="decimal"
        value={input.dailyLimit}
        onChange={(event) => onChange({ dailyLimit: event.target.value })}
        error={errors.dailyLimit}
        hint="The cumulative amount that can leave instantly for trusted destinations in a 24-hour spending window."
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={delayId} className="text-sm font-medium">
          Timelock for delayed withdrawals
        </label>
        <select
          id={delayId}
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
          value={input.delaySeconds}
          aria-invalid={!!errors.delaySeconds}
          aria-describedby={errors.delaySeconds ? `${delayId}-error` : undefined}
          onChange={(event) => onChange({ delaySeconds: Number(event.target.value) })}
        >
          {VAULT_DELAYS.map((delay) => (
            <option key={delay.seconds} value={delay.seconds}>
              {delay.label}
            </option>
          ))}
        </select>
        {errors.delaySeconds ? (
          <p id={`${delayId}-error`} className="text-xs text-emergency-ink">
            {errors.delaySeconds}
          </p>
        ) : null}
      </div>
      <fieldset className="flex flex-col gap-2" aria-describedby={errors.mode ? `${modeId}-error` : undefined}>
        <legend className="mb-1 text-sm font-medium">Security mode</legend>
        <ModeChoice name={modeId} value="strict" current={input.mode} onSelect={(mode) => onChange({ mode })} title="Strict · recommended">
          Delayed withdrawals need both the timelock and explicit guardian approval. No response is not approval.
        </ModeChoice>
        <ModeChoice name={modeId} value="standard" current={input.mode} onSelect={(mode) => onChange({ mode })} title="Standard">
          After the timelock, anyone can execute a request unless it is cancelled or the vault is frozen. Someone must react in time.
        </ModeChoice>
        {errors.mode ? (
          <p id={`${modeId}-error`} className="text-xs text-emergency-ink">
            {errors.mode}
          </p>
        ) : null}
      </fieldset>
    </section>
  );
}
