import { useId } from "react";

import { VAULT_DELAYS, type VaultFormErrors, type VaultFormInput } from "@/domain/vault-form";
import { Field } from "@/ui";

import styles from "./VaultPolicyFields.module.css";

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
    <section className={styles.section} aria-label="Withdrawal policy">
      <Field label={`Daily instant limit (${symbol})`} inputMode="decimal" value={input.dailyLimit}
        onChange={(event) => onChange({ dailyLimit: event.target.value })} error={errors.dailyLimit}
        hint="The cumulative amount that can leave instantly for trusted destinations in a 24-hour spending window." />
      <div className={styles.field}>
        <label htmlFor={delayId}>Timelock for delayed withdrawals</label>
        <select id={delayId} className={styles.select} value={input.delaySeconds}
          aria-invalid={!!errors.delaySeconds} aria-describedby={errors.delaySeconds ? `${delayId}-error` : undefined}
          onChange={(event) => onChange({ delaySeconds: Number(event.target.value) })}>
          {VAULT_DELAYS.map((delay) => <option key={delay.seconds} value={delay.seconds}>{delay.label}</option>)}
        </select>
        {errors.delaySeconds && <p id={`${delayId}-error`} className={styles.error}>{errors.delaySeconds}</p>}
      </div>
      <fieldset className={styles.modes} aria-describedby={errors.mode ? `${modeId}-error` : undefined}>
        <legend>Security mode</legend>
        <label className={styles.mode}>
          <input type="radio" name={modeId} value="strict" checked={input.mode === "strict"}
            onChange={() => onChange({ mode: "strict" })} />
          <span><strong>Strict · recommended</strong><span>Delayed withdrawals need both the timelock and explicit guardian approval. No response is not approval.</span></span>
        </label>
        <label className={styles.mode}>
          <input type="radio" name={modeId} value="standard" checked={input.mode === "standard"}
            onChange={() => onChange({ mode: "standard" })} />
          <span><strong>Standard</strong><span>After the timelock, anyone can execute a request unless it is cancelled or the vault is frozen. Someone must react in time.</span></span>
        </label>
        {errors.mode && <p id={`${modeId}-error`} className={styles.error}>{errors.mode}</p>}
      </fieldset>
    </section>
  );
}
