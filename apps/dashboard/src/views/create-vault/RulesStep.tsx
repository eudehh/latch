import { useId } from "react";

import { Field } from "@/components/latch/Field";
import { formatVaultDelay } from "@/domain/vault-form";
import { DELAY_PRESETS, LIMIT_PRESETS } from "@/domain/vault-wizard";

import { ChoiceGroup } from "./ChoiceGroup";
import type { StepProps } from "./GuardianStep";
import { ModeChoice } from "./ModeChoice";
import { StepHeading } from "./StepHeading";

export function RulesStep({ input, change, errors, symbol }: StepProps & { symbol: string }) {
  const modeId = useId();
  return (
    <div className="flex flex-col gap-6">
      <StepHeading title="Set your rules">
        Small payments to wallets you trust go out instantly. Everything else waits, so you have time to react.
      </StepHeading>
      <section className="flex flex-col gap-2">
        <h4 className="text-sm font-medium">How much can leave instantly per day? <span className="font-normal text-muted-foreground">({symbol})</span></h4>
        <ChoiceGroup
          label="Daily instant limit"
          choices={LIMIT_PRESETS.map((value) => ({ value, label: Number(value).toLocaleString("en-US") }))}
          value={LIMIT_PRESETS.find((value) => value === input.dailyLimit) ?? null}
          onChange={(dailyLimit) => change({ dailyLimit })}
        />
        <Field
          label="Or type an amount"
          inputMode="decimal"
          value={input.dailyLimit}
          onChange={(event) => change({ dailyLimit: event.target.value })}
          error={errors.dailyLimit}
          suffix={symbol}
        />
      </section>
      <section className="flex flex-col gap-2">
        <h4 className="text-sm font-medium">How long do other withdrawals wait?</h4>
        <ChoiceGroup
          label="Timelock"
          choices={DELAY_PRESETS.map((value) => ({ value, label: formatVaultDelay(value) }))}
          value={DELAY_PRESETS.find((value) => value === input.delaySeconds) ?? null}
          onChange={(delaySeconds) => change({ delaySeconds })}
        />
        {errors.delaySeconds ? <p className="text-xs text-emergency-ink">{errors.delaySeconds}</p> : null}
      </section>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Does your guardian have to approve them?</legend>
        <ModeChoice name={modeId} value="strict" current={input.mode} onSelect={(mode) => change({ mode })} title="Yes, always · recommended">
          Waiting withdrawals also need your guardian. Silence is never approval.
        </ModeChoice>
        <ModeChoice name={modeId} value="standard" current={input.mode} onSelect={(mode) => change({ mode })} title="Only if something looks wrong">
          After the wait, a withdrawal goes through unless someone cancels it or freezes the vault.
        </ModeChoice>
      </fieldset>
    </div>
  );
}
